import express from "express";
import { AuthMiddleware } from "../middlewares/UserAuthMiddleware.js";
import {
  login,
  logout,
  register,
  verifyOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  refreshToken,
  getMe,
  updateProfile,
  changePassword,
  getMyOrders,
} from "../controllers/AuthController.js";

const router = express.Router();


router.post("/login", login);
router.post("/register", register);
router.post("/verify-otp", verifyOtp);
router.post("/resend-otp", resendOtp);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.post("/refresh-token", refreshToken);
router.post("/logout", AuthMiddleware, logout);

// Authenticated Profile & Account Settings
router.get("/me", AuthMiddleware, getMe);
router.put("/profile", AuthMiddleware, updateProfile);
router.put("/change-password", AuthMiddleware, changePassword);
router.get("/my-orders", AuthMiddleware, getMyOrders);

export default router;
