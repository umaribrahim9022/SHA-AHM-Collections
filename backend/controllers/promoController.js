import {
  createPromoCodeService,
  getAllPromoCodesService,
  togglePromoCodeService,
  deletePromoCodeService,
  validatePromoCodeService,
} from "../services/CustomerServives.js";

export const createPromoCode = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const promo = await createPromoCodeService(req.body);
    return res.status(201).json({
      success: true,
      message: `Promo code "${promo.code}" created successfully!`,
      data: promo,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to create promo code.",
    });
  }
};

export const getAllPromoCodes = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const promos = await getAllPromoCodesService();
    return res.status(200).json({ success: true, data: promos });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch promo codes.",
    });
  }
};

export const togglePromoCode = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const updated = await togglePromoCodeService(req.params.id);
    return res.status(200).json({
      success: true,
      message: `Promo code "${updated.code}" ${updated.isActive ? "activated" : "paused"}.`,
      data: updated,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to toggle promo code.",
    });
  }
};

export const deletePromoCode = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    await deletePromoCodeService(req.params.id);
    return res.status(200).json({ success: true, message: "Promo code deleted successfully." });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to delete promo code.",
    });
  }
};

export const validatePromoCode = async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const result = await validatePromoCodeService(code, subtotal);
    return res.status(200).json({
      success: true,
      message: `Promo code "${result.promo.code}" applied (${result.promo.discountPercent}% OFF)!`,
      data: result,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Invalid promotion code.",
    });
  }
};

