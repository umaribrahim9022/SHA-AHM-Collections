import {
  registerUserService,
  loginUserService,
  verifyOtpService
} from "../services/AuthServices.js";
import { emailRegex } from "../utils/index.js";
import prisma from "../config/db.js";
import { generateOtp, sendOtpEmail, sendPasswordResetOtpEmail } from "../services/emailsendService.js";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, setTokenCookies, clearTokenCookies } from "../services/ServiceToken.js";
import redis from "../config/redisClients.js";
import { randomUUID } from "crypto";
import bcrypt from "bcrypt";
import {
  validatePasswordBounds,
  safeEqualStrings,
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  isAccountLocked,
  recordFailedLogin,
  clearFailedLogins,
} from "../middleware/securityMiddleware.js";





export const register = async (req, res) => {
  try {
    // Strictly omit role from req.body to prevent privilege escalation
    const { name, email, password } = req.body;


    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({
        success: false,
        message: "All fields must be valid text values."
      });
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required."
      });
    }

    if (cleanName.length > NAME_MAX_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Name must not exceed ${NAME_MAX_LENGTH} characters.`
      });
    }

    if (cleanEmail.length > EMAIL_MAX_LENGTH || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const pwdCheck = validatePasswordBounds(password, { requireComplexity: true });
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        message: pwdCheck.message
      });
    }


    const existingUser = await prisma.customer.findUnique({
      where: { email: cleanEmail }
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "Email already registered."
      });
    }

    // Force Customer role for public registration
    const customer = await registerUserService(cleanName, cleanEmail, password, "Customer");

    const otp = generateOtp();

    await prisma.oTPVerification.upsert({
      where: { email: cleanEmail },
      update: { otp, createdAt: new Date() },
      create: { email: cleanEmail, otp },
    });

    // Send OTP email in the background so registration responds immediately
    sendOtpEmail(cleanEmail, otp).catch((mailErr) => {
      console.error("OTP email failed to send:", mailErr.message);
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully. Please check your email for the OTP to verify your account.",
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: customer.role,
        isVerified: false,
        isActive: false
      }
    });

  } catch (error) {
    console.error("Registration error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to register user."
    });
  }
};


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation & Buffer-Overflow / Length Guard
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > EMAIL_MAX_LENGTH || !emailRegex.test(cleanEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address."
      });
    }

    const pwdCheck = validatePasswordBounds(password, { requireComplexity: false });
    if (!pwdCheck.valid) {
      return res.status(400).json({
        success: false,
        message: pwdCheck.message
      });
    }

    // Brute-force lockout check
    const lockKey = `${req.ip || "ip"}:${cleanEmail}`;
    const lockStatus = isAccountLocked(lockKey);
    if (lockStatus.locked) {
      return res.status(429).json({
        success: false,
        message: `Too many failed login attempts. Try again in ${lockStatus.minutesLeft} minute(s).`
      });
    }

    // Authenticate user
    const customer = await loginUserService(cleanEmail, password);

    if (!customer) {
      recordFailedLogin(lockKey);
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    clearFailedLogins(lockKey);

    // Check email verification
    if (!customer.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in.",
        requiresVerification: true,
        email: customer.email,
      });
    }


    const accessToken = generateAccessToken(customer);
    const refreshToken = generateRefreshToken(customer);
    
    const sessionId = randomUUID();
    
    try {
      await redis.set(
        `session:${sessionId}`,
        JSON.stringify({
          userId: customer.id,
          email: customer.email,
          refreshToken,
          ip: req.ip,
          device: req.headers["user-agent"],
          createdAt: new Date().toISOString(),
        }),
        "EX",
        60 * 60 * 24 * 7
      );
      
      await redis.set(`userSessions:${customer.id}`, sessionId);
    } catch (sessionErr) {
      console.warn("Session caching skipped:", sessionErr.message);
    }

    console.log(sessionId)
    console.log(`userSessions:${customer.id}`, sessionId)


    
    setTokenCookies(res, accessToken, refreshToken);

    const isProd = process.env.NODE_ENV === "production";
    res.cookie("sessionId", sessionId, {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Logged in successfully.",
      accessToken,
      refreshToken,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: customer.role
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({
      success: false,
      message: "Failed to login."
    });
  }
};


export const logout = async (req, res) => {
  try {
    clearTokenCookies(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully."
    });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({
      success: false,
      message: "Failed to logout."
    });
  }
};

export const verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ success: false, message: "Email and OTP are required." });
    }

    const result = await verifyOtpService(email, otp);

    if (result.success && result.user) {
      const accessToken = generateAccessToken(result.user);
      const refreshToken = generateRefreshToken(result.user);
      setTokenCookies(res, accessToken, refreshToken);

      return res.status(result.status).json({
        success: true,
        message: result.message,
        accessToken,
        refreshToken,
        user: result.user,
      });
    }

    return res.status(result.status).json({ success: result.success, message: result.message });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "OTP verification failed." });
  }
};

export const resendOtp = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required." });
    }

    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer) {
      return res.status(404).json({ success: false, message: "No account found with this email." });
    }

    if (customer.isVerified) {
      return res.status(400).json({ success: false, message: "Account is already verified. Please sign in." });
    }

    const otp = generateOtp();
    await prisma.oTPVerification.upsert({
      where: { email },
      update: { otp, createdAt: new Date() },
      create: { email, otp },
    });

    sendOtpEmail(email, otp).catch((mailErr) => {
      console.error("Resend OTP email failed:", mailErr.message);
    });

    return res.status(200).json({
      success: true,
      message: "A new OTP has been sent to your email.",
    });
  } catch (error) {
    console.error("Resend OTP error:", error);
    return res.status(500).json({ success: false, message: "Failed to resend OTP." });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim();

    if (!email || !emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    const customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer) {
      return res.status(404).json({ success: false, message: "No account found with this email." });
    }

    const otp = generateOtp();
    await prisma.oTPVerification.upsert({
      where: { email },
      update: { otp, createdAt: new Date() },
      create: { email, otp },
    });

    sendPasswordResetOtpEmail(email, otp).catch((mailErr) => {
      console.error("Password reset email failed:", mailErr.message);
    });

    return res.status(200).json({
      success: true,
      message: "Password reset code sent to your email.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ success: false, message: "Failed to send password reset code." });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim();
    const otp = String(req.body?.otp || "").trim();
    const newPassword = String(req.body?.newPassword || "");

    if (!email || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: "Email, OTP, and new password are required." });
    }

    if (email.length > EMAIL_MAX_LENGTH || !emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, message: "OTP must be a valid 6-digit code." });
    }

    const pwdCheck = validatePasswordBounds(newPassword, { requireComplexity: true });
    if (!pwdCheck.valid) {
      return res.status(400).json({ success: false, message: pwdCheck.message });
    }

    const record = await prisma.oTPVerification.findUnique({ where: { email } });
    if (!record) {
      return res.status(404).json({ success: false, message: "No reset code found. Please request a new one." });
    }

    const TEN_MINUTES = 10 * 60 * 1000;
    const isExpired = Date.now() - new Date(record.createdAt).getTime() > TEN_MINUTES;
    if (isExpired) {
      await prisma.oTPVerification.delete({ where: { email } });
      return res.status(400).json({ success: false, message: "Reset code has expired. Please request a new one." });
    }

    if (!safeEqualStrings(record.otp, otp)) {
      return res.status(400).json({ success: false, message: "Invalid reset code. Please try again." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.customer.update({
      where: { email },
      data: { password: hashedPassword, isVerified: true, isActive: true },
    });

    await prisma.oTPVerification.delete({ where: { email } });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully! Please sign in with your new password.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({ success: false, message: "Failed to reset password." });
  }
};

// ─── REFRESH TOKEN ─────────────────────────────────────────────────────────────
export const refreshToken = async (req, res) => {
  try {
    const token =
      req.cookies?.refreshToken ||
      req.body?.refreshToken ||
      req.headers?.["x-refresh-token"];

    if (!token) {
      return res.status(401).json({ message: "Refresh token missing." });
    }

    // Verify the refresh token — throws if expired or invalid
    const decoded = verifyRefreshToken(token);

    // Issue a fresh access + refresh token pair (rotation)
    const tokenPayload = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };
    const accessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    setTokenCookies(res, accessToken, newRefreshToken);

    return res.status(200).json({
      success: true,
      message: "Token refreshed successfully.",
      accessToken,
      refreshToken: newRefreshToken,
    });

  } catch (error) {
    console.error("Refresh token error:", error.message);
    return res.status(403).json({ message: "Invalid or expired refresh token." });
  }
};

// ─── GET CURRENT USER PROFILE ──────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const customer = await prisma.customer.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        role: true,
        isVerified: true,
        createdAt: true,
        _count: {
          select: {
            orders: true,
            wishlist: true,
          },
        },
      },
    });

    if (!customer) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone || "",
        address: customer.address || "",
        city: customer.city || "",
        role: customer.role,
        isVerified: customer.isVerified,
        createdAt: customer.createdAt,
        ordersCount: customer._count?.orders ?? 0,
        wishlistCount: customer._count?.wishlist ?? 0,
      },
    });
  } catch (error) {
    console.error("getMe error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to load profile." });
  }
};

// ─── UPDATE PROFILE (NAME) ─────────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const { name: rawName, phone: rawPhone, address: rawAddress, city: rawCity } = req.body || {};
    if (typeof rawName !== "string") {
      return res.status(400).json({ success: false, message: "Name is required." });
    }

    const cleanName = rawName.trim().replace(/\s+/g, " ");
    if (cleanName.length < 2 || cleanName.length > NAME_MAX_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Name must be between 2 and ${NAME_MAX_LENGTH} characters.`,
      });
    }

    const updateData = { name: cleanName };
    if (typeof rawPhone === "string") updateData.phone = rawPhone.trim().slice(0, 30);
    if (typeof rawAddress === "string") updateData.address = rawAddress.trim().slice(0, 300);
    if (typeof rawCity === "string") updateData.city = rawCity.trim().slice(0, 80);

    const updated = await prisma.customer.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        city: true,
        role: true,
        isVerified: true,
        createdAt: true,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully!",
      user: updated,
    });
  } catch (error) {
    console.error("updateProfile error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to update profile." });
  }
};

// ─── CHANGE PASSWORD ───────────────────────────────────────────────────────────
export const changePassword = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== "string" || !currentPassword) {
      return res.status(400).json({ success: false, message: "Current password is required." });
    }

    const pwdCheck = validatePasswordBounds(newPassword, { requireComplexity: true });
    if (!pwdCheck.valid) {
      return res.status(400).json({ success: false, message: pwdCheck.message });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from your current password.",
      });
    }

    const customer = await prisma.customer.findUnique({ where: { id: userId } });
    if (!customer) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const isMatch = await bcrypt.compare(currentPassword, customer.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: "Current password is incorrect." });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await prisma.customer.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully!",
    });
  } catch (error) {
    console.error("changePassword error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to change password." });
  }
};

// ─── GET MY ORDERS ─────────────────────────────────────────────────────────────
export const getMyOrders = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const orders = await prisma.orders.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: "desc" },
      include: {
        orderItems: {
          include: {
            product: {
              select: {
                id: true,
                title: true,
                name: true,
                productImg: true,
                price: true,
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    console.error("getMyOrders error:", error.message);
    return res.status(500).json({ success: false, message: "Failed to fetch your orders." });
  }
};
