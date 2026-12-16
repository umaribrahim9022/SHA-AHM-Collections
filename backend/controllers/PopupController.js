import fs from "fs";
import path from "path";
import prisma from "../config/db.js";
import { fastCacheGet, fastCacheSet, fastCacheInvalidate } from "../utils/fastCache.js";

const DATA_DIR = path.resolve("data");
const CONFIG_PATH = path.join(DATA_DIR, "popupConfig.json");

const DEFAULT_CONFIG = {
  isEnabled: true,
  heading: "EXCLUSIVE LIMITED TIME OFFER",
  delaySeconds: 1,
  mode: "auto-discounts", // "auto-discounts" | "selected-products" | "custom-announcement"
  selectedProductIds: [],
  customBadge: "SPECIAL OFFER",
  customTitle: "New Bridal & Festive Collection",
  customDescription: "Discover handcrafted bridal lehengas, party wear & stitched suits with nationwide Cash on Delivery.",
  customImage: "/hero/dress-3.webp",
  customCtaText: "Shop Collection",
  customCtaLink: "/discounts",
};

const readConfigFromDb = async () => {
  try {
    if (!prisma.popupConfig?.findUnique) return null;
    const doc = await prisma.popupConfig.findUnique({ where: { key: "default" } });
    if (!doc) return null;
    const { id, key, ...rest } = doc;
    return { ...DEFAULT_CONFIG, ...rest };
  } catch {
    return null;
  }
};

const saveConfigToDb = async (config) => {
  try {
    if (!prisma.popupConfig?.upsert) return false;
    await prisma.popupConfig.upsert({
      where: { key: "default" },
      update: {
        isEnabled: config.isEnabled,
        heading: config.heading,
        delaySeconds: config.delaySeconds,
        mode: config.mode,
        selectedProductIds: config.selectedProductIds,
        customBadge: config.customBadge,
        customTitle: config.customTitle,
        customDescription: config.customDescription,
        customImage: config.customImage,
        customCtaText: config.customCtaText,
        customCtaLink: config.customCtaLink,
      },
      create: {
        key: "default",
        isEnabled: config.isEnabled,
        heading: config.heading,
        delaySeconds: config.delaySeconds,
        mode: config.mode,
        selectedProductIds: config.selectedProductIds,
        customBadge: config.customBadge,
        customTitle: config.customTitle,
        customDescription: config.customDescription,
        customImage: config.customImage,
        customCtaText: config.customCtaText,
        customCtaLink: config.customCtaLink,
      },
    });
    return true;
  } catch {
    return false;
  }
};

const readConfig = () => {
  try {
    if (!fs.existsSync(CONFIG_PATH)) {
      return { ...DEFAULT_CONFIG };
    }
    const raw = fs.readFileSync(CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_CONFIG, ...parsed };
  } catch (err) {
    console.error("Failed to read popupConfig.json, using default:", err.message);
    return { ...DEFAULT_CONFIG };
  }
};

const writeConfig = (config) => {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2), "utf8");
};

const formatProductForPopup = (p) => {
  const price = Number(p.price) || 0;
  const discount = Number(p.Discount) || 0;
  const finalPrice = discount > 0 ? Math.round(price * (1 - discount / 100)) : price;
  return {
    id: p.id,
    title: p.title || p.name,
    name: p.name,
    description: p.description,
    price,
    Discount: discount,
    finalPrice,
    productImg: p.productImg,
  };
};

// Public: GET /popup-settings
export const getPopupSettings = async (req, res) => {
  try {
    const cacheKey = "popup:settings";
    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memCached,
      });
    }

    const config = (await readConfigFromDb()) || readConfig();
    let products = [];

    if (config.isEnabled) {
      if (config.mode === "selected-products" && Array.isArray(config.selectedProductIds) && config.selectedProductIds.length > 0) {
        const found = await prisma.products.findMany({
          where: { id: { in: config.selectedProductIds } },
        });
        // Preserve admin's selection order
        const byId = new Map(found.map((p) => [p.id, p]));
        products = config.selectedProductIds
          .map((id) => byId.get(id))
          .filter(Boolean)
          .map(formatProductForPopup);
      } else if (config.mode === "auto-discounts") {
        const top = await prisma.products.findMany({
          where: { Discount: { gt: 0 } },
          orderBy: { Discount: "desc" },
          take: 3,
        });
        products = top.map(formatProductForPopup);
      }
    }

    const payload = { ...config, products };
    fastCacheSet(cacheKey, payload, 60_000);

    return res.status(200).json({
      success: true,
      source: "database",
      data: payload,
    });
  } catch (error) {
    console.error("getPopupSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load popup settings.",
    });
  }
};

// Admin-only: PUT /popup-settings
export const updatePopupSettings = async (req, res) => {
  try {
    const body = req.body || {};
    const allowedModes = ["auto-discounts", "selected-products", "custom-announcement"];
    const mode = allowedModes.includes(body.mode) ? body.mode : "auto-discounts";

    const delayNum = Number(body.delaySeconds);
    const delaySeconds = Number.isFinite(delayNum) ? Math.max(0, Math.min(30, Math.round(delayNum))) : 1;

    const selectedProductIds = Array.isArray(body.selectedProductIds)
      ? body.selectedProductIds.filter((id) => typeof id === "string" && id.trim().length > 0).slice(0, 6)
      : [];

    const nextConfig = {
      isEnabled: Boolean(body.isEnabled),
      heading: String(body.heading || DEFAULT_CONFIG.heading).trim().slice(0, 80) || DEFAULT_CONFIG.heading,
      delaySeconds,
      mode,
      selectedProductIds,
      customBadge: String(body.customBadge || "").trim().slice(0, 40),
      customTitle: String(body.customTitle || "").trim().slice(0, 100),
      customDescription: String(body.customDescription || "").trim().slice(0, 300),
      customImage: String(body.customImage || "").trim().slice(0, 500),
      customCtaText: String(body.customCtaText || "Shop Now").trim().slice(0, 40),
      customCtaLink: String(body.customCtaLink || "/discounts").trim().slice(0, 200),
      updatedAt: new Date().toISOString(),
    };

    const savedToDb = await saveConfigToDb(nextConfig);
    if (!savedToDb) {
      writeConfig(nextConfig);
    }
    fastCacheInvalidate("popup:settings");

    return res.status(200).json({
      success: true,
      message: "Popup settings updated successfully!",
      data: nextConfig,
    });
  } catch (error) {
    console.error("updatePopupSettings error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save popup settings.",
    });
  }
};

