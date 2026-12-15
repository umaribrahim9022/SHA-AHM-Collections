import crypto from "crypto";
import zlib from "zlib";

// ─── Native Zero-Dependency Gzip Compression Middleware ─────────────────────────
export const gzipCompressionMiddleware = (req, res, next) => {
  const acceptEncoding = String(req.headers["accept-encoding"] || "");
  if (!acceptEncoding.includes("gzip")) return next();

  const origJson = res.json.bind(res);
  res.json = (body) => {
    try {
      const jsonStr = JSON.stringify(body);
      if (jsonStr.length < 1024) {
        return origJson(body);
      }
      const compressed = zlib.gzipSync(jsonStr);
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Length", compressed.length);
      return res.send(compressed);
    } catch {
      return origJson(body);
    }
  };
  next();
};

// ─── Password & Field Length Constants (Buffer-Overflow & Bcrypt 72-Byte Guard) ──
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 64;
export const PASSWORD_MAX_BYTES = 72; // bcrypt silently truncates past 72 UTF-8 bytes
export const EMAIL_MAX_LENGTH = 254;  // RFC 5321
export const NAME_MAX_LENGTH = 100;

/**
 * Validates password against oversized payloads (buffer-overflow / DoS),
 * null-byte injection, bcrypt 72-byte truncation, and complexity rules.
 */
export const validatePasswordBounds = (password, { requireComplexity = true } = {}) => {
  if (typeof password !== "string") {
    return { valid: false, message: "Password must be a valid string." };
  }
  if (password.includes("\0")) {
    return { valid: false, message: "Password contains invalid control characters." };
  }
  if (password.length > PASSWORD_MAX_LENGTH || Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
    return {
      valid: false,
      message: `Password must not exceed ${PASSWORD_MAX_LENGTH} characters (max ${PASSWORD_MAX_BYTES} bytes).`,
    };
  }
  if (requireComplexity) {
    if (password.length < PASSWORD_MIN_LENGTH) {
      return {
        valid: false,
        message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`,
      };
    }
    if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
      return {
        valid: false,
        message: "Password must include at least one uppercase letter, one lowercase letter, and one number.",
      };
    }
  } else if (password.length === 0) {
    return { valid: false, message: "Password is required." };
  }
  return { valid: true };
};

export const safeEqualStrings = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

// ─── OWASP HTTP Security Headers Middleware ─────────────────────────────────────
export const securityHeadersMiddleware = (req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-XSS-Protection", "0");
  res.setHeader("Permissions-Policy", "camera=(), geolocation=(), payment=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: https:; frame-ancestors 'none'"
  );
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
};

// ─── NoSQL Injection, Null-Byte & Prototype Pollution Sanitizer ─────────────────
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const sanitizeValue = (value, depth = 0) => {
  if (depth > 12 || value == null) return value;
  if (typeof value === "string") {
    return value.replace(/\0/g, "");
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith("$") || key.includes(".")) {
        continue; // strip MongoDB operators and prototype-pollution keys
      }
      clean[key] = sanitizeValue(val, depth + 1);
    }
    return clean;
  }
  return value;
};

export const sanitizeInputMiddleware = (req, res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeValue(req.body);
  }
  if (req.params && typeof req.params === "object") {
    for (const key of Object.keys(req.params)) {
      if (typeof req.params[key] === "string") {
        req.params[key] = req.params[key].replace(/\0/g, "");
      }
    }
  }
  next();
};

// ─── Sliding-Window Rate Limiter (Brute-Force & DoS Protection) ─────────────────
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  max = 100,
  message = "Too many requests. Please try again later.",
} = {}) => {
  const hits = new Map();

  // Periodic cleanup so memory never grows unbounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits.entries()) {
      if (now > entry.resetAt) hits.delete(ip);
    }
  }, Math.min(windowMs, 5 * 60 * 1000));
  cleanupTimer.unref?.();

  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || "unknown";
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    record.count += 1;
    if (record.count > max) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message,
      });
    }
    return next();
  };
};

// ─── Failed Login Account Lockout Tracker ───────────────────────────────────────
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const failedLogins = new Map();

export const isAccountLocked = (key) => {
  const rec = failedLogins.get(key);
  if (!rec) return { locked: false };
  if (rec.lockUntil && Date.now() < rec.lockUntil) {
    const mins = Math.ceil((rec.lockUntil - Date.now()) / 60000);
    return { locked: true, minutesLeft: mins };
  }
  if (rec.lockUntil && Date.now() >= rec.lockUntil) {
    failedLogins.delete(key);
  }
  return { locked: false };
};

export const recordFailedLogin = (key) => {
  const rec = failedLogins.get(key) || { count: 0, lockUntil: null };
  rec.count += 1;
  if (rec.count >= MAX_FAILED_ATTEMPTS) {
    rec.lockUntil = Date.now() + LOCKOUT_MS;
  }
  failedLogins.set(key, rec);
};

export const clearFailedLogins = (key) => {
  failedLogins.delete(key);
};

