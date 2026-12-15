import prisma from "../config/db.js";
import redis from "../config/redisClients.js";
import { fastCacheGet, fastCacheSet } from "../utils/fastCache.js";
import {
  getAllAdminsService,
  convertToAdminService,
  findCustomerByEmailService,
  getOverviewService,
  toggleWishlistService,
  getAllCustomersService,
  createCustomerByAdminService,
  deleteCustomerService,
  toggleCustomerRoleService,
} from "../services/CustomerServives.js";
import { subscribeToNewsletterBrevo, sendCampaignBroadcastEmail } from "../services/emailsendService.js";

export const getAllAdmins = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const admins = await getAllAdminsService();
    return res.status(200).json({
      success: true,
      message: "Admins retrieved successfully.",
      data: admins,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve admins." });
  }
};

export const convertToAdmin = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, message: "Customer ID is required." });
    }

    const updated = await convertToAdminService(id);
    return res.status(200).json({
      success: true,
      message: "Customer has been promoted to Admin.",
      data: updated,
    });
  } catch (error) {
    if (error.message === "Customer not found") {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }
    if (error.message === "Customer is already an Admin") {
      return res.status(409).json({ success: false, message: "Customer is already an Admin." });
    }
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to convert customer to admin." });
  }
};

export const findCustomerByEmail = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email query parameter is required." });
    }

    const customer = await findCustomerByEmailService(email);
    if (!customer) {
      return res.status(404).json({ success: false, message: "No user found with that email." });
    }

    return res.status(200).json({ success: true, message: "User found.", data: customer });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to find user by email." });
  }
};

export const getOverview = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const cacheKey = "overview";
    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Overview retrieved successfully.",
        data: memCached,
      });
    }

    const cachedOverview = await redis.get(cacheKey);
    if (cachedOverview) {
      const parsed = JSON.parse(cachedOverview);
      fastCacheSet(cacheKey, parsed, 30_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Overview retrieved successfully.",
        data: parsed,
      });
    }

    const overview = await getOverviewService();
    fastCacheSet(cacheKey, overview, 30_000);
    redis.set(cacheKey, JSON.stringify(overview), "EX", 300).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Overview retrieved successfully.",
      data: overview,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve overview." });
  }
};

export const toggleWishlist = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ success: false, message: "Product ID is required." });
    }

    const result = await toggleWishlistService(customerId, productId);
    return res.status(200).json({
      success: true,
      message: result.wishlisted ? "Added to wishlist!" : "Removed from wishlist.",
      data: result,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to toggle wishlist." });
  }
};

export const getAllCustomers = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const customers = await getAllCustomersService();
    return res.status(200).json({
      success: true,
      message: "Customers retrieved successfully.",
      data: customers,
    });
  } catch (error) {
    console.error("Error fetching customers:", error);
    return res.status(500).json({ success: false, message: "Failed to retrieve customers." });
  }
};

export const createCustomerByAdmin = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    const customer = await createCustomerByAdminService(name, email, password, role);
    return res.status(201).json({
      success: true,
      message: `User created successfully as ${customer.role}.`,
      data: customer,
    });
  } catch (error) {
    console.error("Error creating customer:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to create user." });
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const { id } = req.params;
    const deleted = await deleteCustomerService(id);
    return res.status(200).json({
      success: true,
      message: `User ${deleted.name} has been deleted.`,
      data: deleted,
    });
  } catch (error) {
    console.error("Error deleting customer:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to delete customer." });
  }
};

export const toggleCustomerRole = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const { id } = req.params;
    const updated = await toggleCustomerRoleService(id);
    return res.status(200).json({
      success: true,
      message: `User role changed to ${updated.role}.`,
      data: updated,
    });
  } catch (error) {
    console.error("Error toggling customer role:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to change user role." });
  }
};

export const subscribeNewsletter = async (req, res) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Please enter a valid email address." });
    }

    await subscribeToNewsletterBrevo(email);
    prisma.newsletterSubscriber
      ?.upsert?.({
        where: { email },
        update: {},
        create: { email },
      })
      .catch(() => {});
    return res.status(200).json({
      success: true,
      message: "Subscribed! Please check your email for confirmation.",
    });
  } catch (error) {
    console.error("Newsletter subscription error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to subscribe to newsletter.",
    });
  }
};

export const getNewsletterSubscribers = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }
    const subscribers = await prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: "desc" },
    });
    return res.status(200).json({ success: true, data: subscribers });
  } catch (error) {
    console.error("getNewsletterSubscribers error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load newsletter subscribers.",
    });
  }
};

export const sendNewsletterBroadcast = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { campaignType, subject, headline, message, promoCode, ctaText, ctaLink, recipients } =
      req.body || {};

    if (!subject || !String(subject).trim() || !message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject and message are required for a campaign broadcast.",
      });
    }

    let targetEmails = Array.isArray(recipients)
      ? recipients.map((e) => String(e).trim().toLowerCase()).filter(Boolean)
      : [];

    if (targetEmails.length === 0) {
      const dbSubs = await prisma.newsletterSubscriber.findMany({ select: { email: true } });
      targetEmails = dbSubs.map((s) => s.email);
    }

    if (targetEmails.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No subscribers found to broadcast to.",
      });
    }

    await sendCampaignBroadcastEmail({
      to: targetEmails.join(","),
      campaignType,
      subject: String(subject).trim(),
      headline: String(headline || "").trim(),
      message: String(message).trim(),
      promoCode: String(promoCode || "").trim(),
      ctaText: String(ctaText || "Shop Now").trim(),
      ctaLink: String(ctaLink || "").trim(),
    });

    return res.status(200).json({
      success: true,
      message: `Campaign broadcast sent to ${targetEmails.length} subscriber(s)!`,
    });
  } catch (error) {
    console.error("sendNewsletterBroadcast error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to send broadcast campaign.",
    });
  }
};

