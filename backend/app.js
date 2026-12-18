import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import prisma from "./config/db.js";
import customerRoutes from "./routes/CustomerRoutes.js";
import authRoutes from "./routes/AuthRoutes.js";
import redis from "./config/redisClients.js";
import { isCloudinaryConfigured } from "./config/cloudinary.js";
import { gumroadWebhook } from "./controllers/orderController.js";
import { captureException, isSentryConfigured } from "./utils/errorTracker.js";
import {
  securityHeadersMiddleware,
  sanitizeInputMiddleware,
  createRateLimiter,
  gzipCompressionMiddleware,
} from "./middleware/securityMiddleware.js";

const app = express();

// Trust Railway/Vercel reverse proxies so secure cookies & rate-limiting IP work accurately
app.set("trust proxy", 1);

// Hide Express stack fingerprint
app.disable("x-powered-by");

// OWASP HTTP Security Headers + Gzip Compression
app.use(securityHeadersMiddleware);
app.use(gzipCompressionMiddleware);

app.use(
  cors({
    origin: [
      "http://localhost",
      "http://localhost:5173",
      ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : []),
    ],
    credentials: true,
    exposedHeaders: ["X-New-Access-Token"],
  })
);

// Gumroad Ping Webhook — must be before express.json()
app.post(
  "/webhook/gumroad",
  express.urlencoded({ extended: true, limit: "100kb" }),
  gumroadWebhook
);

// Allow larger JSON payload ONLY on image upload route; strict 100kb cap everywhere else
app.use("/upload-image", express.json({ limit: "10mb" }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());

// Strip NoSQL operators ($ / .), null bytes, and prototype-pollution keys
app.use(sanitizeInputMiddleware);

// Rate limiting (strict on auth endpoints, general cap on API)
const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: "Too many authentication attempts. Please try again after 15 minutes.",
});
const apiRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 400,
  message: "Too many requests from this IP. Please slow down.",
});

app.use("/uploads", express.static(path.resolve("uploads")));

// Lightweight health check for deployment / uptime monitoring
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    services: {
      redis: redis.status || "offline",
      cloudinary: isCloudinaryConfigured ? "configured" : "local-fallback",
      errorTracking: isSentryConfigured ? "sentry" : "structured-console",
    },
  });
});

app.use("/auth", authRateLimiter, authRoutes);
app.use("/", apiRateLimiter, customerRoutes);

// Handle oversized JSON payloads cleanly (buffer-overflow / DoS protection)
app.use((err, req, res, next) => {
  if (err?.type === "entity.too.large") {
    return res.status(413).json({
      success: false,
      message: "Request payload exceeds maximum allowed size.",
    });
  }
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message: "Invalid JSON payload.",
    });
  }
  captureException(err, {
    method: req.method,
    path: req.originalUrl,
    ip: req.ip,
  });
  return res.status(err?.statusCode || 500).json({
    success: false,
    message: process.env.NODE_ENV === "production" ? "Internal Server Error" : err?.message || "Internal Server Error",
  });
});

app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
  });
});

export default app;
