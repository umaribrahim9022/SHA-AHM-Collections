import jwt from 'jsonwebtoken';
import prisma from "../config/db.js";
import { fastCacheGet, fastCacheSet } from "../utils/fastCache.js";
import { generateAccessToken, setTokenCookies, clearTokenCookies } from "../services/ServiceToken.js";

const getCachedCustomer = async (userId) => {
  const key = `auth:user:${userId}`;
  const cached = fastCacheGet(key);
  if (cached) return cached;

  const customer = await prisma.customer.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });
  if (customer) {
    fastCacheSet(key, customer, 120_000);
  }
  return customer;
};

export const AuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers?.authorization || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
    const accessToken = req.cookies?.accessToken || bearerToken;
    const refreshToken = req.cookies?.refreshToken || req.headers?.["x-refresh-token"];
  
    if (!accessToken && !refreshToken) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please log in.",
      });
    }

    let decoded = null;
    let isAccessTokenExpired = false;


    if (accessToken) {
      try {
        decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
        console.log(" Access token is valid");
      } catch (error) {
        if (error.name === 'TokenExpiredError') {
          isAccessTokenExpired = true;
          console.log("⏰ Access token expired at:", error.expiredAt);
        } else {
          console.log("Invalid access token:", error.message);
          return res.status(401).json({
            success: false,
            message: "Invalid access token.",
            code: "INVALID_ACCESS_TOKEN"
          });
        }
      }
    }

    // If access token is valid, proceed
    if (decoded && !isAccessTokenExpired) {
      const customer = await getCachedCustomer(decoded.id);

      if (!customer) {
        return res.status(401).json({
          success: false,
          message: "User not found. Please log in again.",
          code: "USER_NOT_FOUND"
        });
      }

      req.user = customer;
      req.role = customer.role;
      req.isNewToken = false;

      console.log(` User authenticated: ${customer.email}`);
      return next();
    }

    // If access token expired or missing, try refresh token
    if (isAccessTokenExpired || !decoded) {
      console.log(" Attempting to refresh token...");

      // Check if refresh token exists
      if (!refreshToken) {
        return res.status(401).json({
          success: false,
          message: "Session expired. Please log in again.",
        });
      }

      try {
        // Verify refresh token
        console.log("Verifying refresh token...");
        let refreshDecoded = jwt.verify(refreshToken, process.env.JWT_SECRET);
        console.log(" Refresh token is valid");

        // Get user from cache/database
        const customer = await getCachedCustomer(refreshDecoded.id);

        if (!customer) {
          return res.status(401).json({
            success: false,
            message: "User not found. Please log in again.",
            code: "USER_NOT_FOUND"
          });
        }

        // Generate new access token (keep refresh token if it's still valid)
        const newAccessToken = generateAccessToken(customer);
        console.log("New access token generated");

        // Set new token in cookies (and expose via header for mobile Bearer clients)
        setTokenCookies(res, newAccessToken, refreshToken);
        res.setHeader("X-New-Access-Token", newAccessToken);

        // Attach user to request
        req.user = customer;
        req.role = customer.role;
        req.isNewToken = true;

        console.log(`Token refreshed for user: ${customer.email}`);
        return next();

      } catch (refreshError) {
        console.error("Refresh token error");

        // Handle specific refresh token errors
        if (refreshError.name === 'TokenExpiredError') {
          // Clear expired tokens
          clearTokenCookies(res);
          console.log("🗑️ Expired tokens cleared");
          return res.status(401).json({
            success: false,
            message: "Your session has expired. Please log in again.",
            code: "REFRESH_TOKEN_EXPIRED",
            expiredAt: refreshError.expiredAt
          });
        } 
        
        if (refreshError.name === 'JsonWebTokenError') {
          return res.status(401).json({
            success: false,
            message: "Invalid refresh token. Please log in again.",
            code: "INVALID_REFRESH_TOKEN"
          });
        }

        // Any other error
        return res.status(401).json({
          success: false,
          message: "Authentication failed. Please log in again.",
          code: "AUTH_FAILED"
        });
      }
    }

    // This should never be reached, but just in case
    return res.status(401).json({
      success: false,
      message: "Authentication failed.",
      code: "AUTH_ERROR"
    });

  } catch (error) {
    console.error("🔥 Auth middleware critical error:", error);
    return res.status(500).json({
      success: false,
      message: "Authentication failed. Please try again.",
    });
  }
};

export const AdminMiddleware = (req, res, next) => {
  try {
    if (!req.user || req.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: "Access denied. Administrator privileges required.",
        code: "FORBIDDEN_NOT_ADMIN"
      });
    }
    next();
  } catch (error) {
    console.error("🔥 Admin middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Authorization check failed."
    });
  }
};

export const OptionalAuthMiddleware = async (req, res, next) => {
  try {
    const accessToken = req.cookies?.accessToken;
    if (!accessToken) return next();

    const decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
    const customer = await prisma.customer.findUnique({
      where: { id: decoded.id },
      select: { id: true, name: true, email: true, role: true },
    });

    if (customer) {
      req.user = customer;
      req.role = customer.role;
    }
  } catch {
    // Ignore invalid/expired tokens for guest-capable endpoints
  }
  return next();
};
