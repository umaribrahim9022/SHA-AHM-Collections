import Redis from "ioredis";

const redisOptions = {
  family: 0, // Support IPv6 & IPv4 resolution (required for Railway *.railway.internal)
  maxRetriesPerRequest: 1, // Never hang indefinitely on disconnected Redis
  connectTimeout: process.env.REDIS_URL ? 5000 : 1500, // Allow private network handshake on Railway
  retryStrategy(times) {
    if (process.env.REDIS_URL) {
      if (times > 6) {
        return null;
      }
      return Math.min(times * 500, 3000);
    }
    if (times > 2) {
      // Stop retrying quickly to eliminate background connection spam & lag
      return null;
    }
    return 1000;
  },
  enableOfflineQueue: false,
  lazyConnect: true, // Don't block application boot sequence
};

// Configured for ultra-low latency & non-blocking execution (supports REDIS_URL for Upstash/Redis Cloud or local host/port)
const rawRedis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, redisOptions)
  : new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
      password: process.env.REDIS_PASSWORD || undefined,
      ...redisOptions,
    });

// Non-blocking connection attempt
rawRedis.connect().catch(() => {
  // Silent fallback: Database will be used directly
});

rawRedis.on("connect", () => {
  console.log("✅ Redis is connected and ready");
});

rawRedis.on("error", (error) => {
  // Suppress uncaught error spam when Redis is offline
});

// Resilient Proxy: if Redis is not ready or throws, fails gracefully in 0ms without crashing endpoints
const redis = new Proxy(rawRedis, {
  get(target, prop) {
    const orig = target[prop];
    if (typeof orig === "function") {
      return async function (...args) {
        if (target.status !== "ready") {
          // If Redis is offline or connecting, skip instantly without throwing
          return null;
        }
        try {
          return await orig.apply(target, args);
        } catch (err) {
          // Graceful fallback to database
          return null;
        }
      };
    }
    return orig;
  },
});

/**
 * Plain ioredis connection options specifically for BullMQ (Queue / Worker).
 * BullMQ MUST NOT receive the async-wrapped Proxy above, or `queue.add()` can hang.
 */
export const createBullConnectionOptions = () => {
  const baseOpts = {
    family: 0,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    connectTimeout: 5000,
  };

  if (process.env.REDIS_URL) {
    try {
      const parsed = new URL(process.env.REDIS_URL);
      return {
        ...baseOpts,
        host: parsed.hostname,
        port: parseInt(parsed.port || "6379", 10),
        username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
        password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
        ...(parsed.protocol === "rediss:" ? { tls: {} } : {}),
      };
    } catch {
      return null;
    }
  }

  if (process.env.REDIS_HOST) {
    return {
      ...baseOpts,
      host: process.env.REDIS_HOST,
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
      password: process.env.REDIS_PASSWORD || undefined,
    };
  }

  return null;
};

export default redis;
