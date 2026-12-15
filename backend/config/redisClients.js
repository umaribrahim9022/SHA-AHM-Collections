import Redis from "ioredis";

const redisOptions = {
  maxRetriesPerRequest: 1, // Never hang indefinitely on disconnected Redis
  connectTimeout: 1500,    // Abort slow socket connection attempts quickly
  retryStrategy(times) {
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

export default redis;
