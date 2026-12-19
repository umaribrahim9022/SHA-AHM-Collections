import fs from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import redis from "../config/redisClients.js";
import { fastCacheGet, fastCacheSet, fastCacheInvalidate } from "../utils/fastCache.js";
import { isCloudinaryConfigured, uploadDataUrlToCloudinary } from "../config/cloudinary.js";
import { searchProducts } from "../services/elasticsearchService.js";
import {
  createProductService,
  getAllProductsService,
  getAllCategoriesService,
  getNewArrivalsService,
  getTrendingProductsService,
  getTopDiscountedProductsService,
  getProductByIdService,
  updateProductService,
  deleteProductService,
  toggleProductTrendingService,
} from "../services/CustomerServives.js";
import prisma from "../config/db.js";
import { emailQueue } from "../queues/emailQueue.js";
import { sendBackInStockEmail } from "../services/emailsendService.js";

const escapeHtmlAttr = (val) =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const invalidateProductCaches = async (productId = null, categoryIds = []) => {
  fastCacheInvalidate();
  const keys = [
    "products:all",
    "products:trending",
    "products:top-discounted",
    "products:new-arrivals",
    "storefront:home",
  ];
  if (productId) keys.push(`product:${productId}`);
  const uniqueCatIds = [...new Set(categoryIds.filter(Boolean))];
  for (const catId of uniqueCatIds) {
    keys.push(`products:category:${catId}`, `category:products:${catId}`);
  }
  try {
    if (keys.length > 0) {
      await Promise.race([
        redis.del(...keys),
        new Promise((resolve) => setTimeout(resolve, 1500)),
      ]);
    }
  } catch (err) {
    console.warn("Redis cache clear warning:", err.message);
  }
};

export const uploadImage = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { dataUrl } = req.body;
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ success: false, message: "Image data is required." });
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,(.+)$/i);
    if (!match) {
      return res.status(400).json({
        success: false,
        message: "Invalid image format. Use PNG, JPG, WEBP, or GIF.",
      });
    }

    if (isCloudinaryConfigured) {
      const uploaded = await uploadDataUrlToCloudinary(dataUrl);
      if (uploaded?.url) {
        return res.status(200).json({
          success: true,
          url: uploaded.url,
          publicId: uploaded.publicId,
          provider: "cloudinary",
        });
      }
    }

    const ext = match[1].toLowerCase() === "jpeg" ? "jpg" : match[1].toLowerCase();
    const buffer = Buffer.from(match[2], "base64");

    const uploadsDir = path.resolve("uploads");
    await fs.mkdir(uploadsDir, { recursive: true });

    const filename = `${randomUUID()}.${ext}`;
    await fs.writeFile(path.join(uploadsDir, filename), buffer);

    const url = `${req.protocol}://${req.get("host")}/uploads/${filename}`;
    return res.status(200).json({ success: true, url, provider: "local" });
  } catch (error) {
    console.error("Image upload error:", error);
    return res.status(500).json({ success: false, message: "Failed to upload image." });
  }
};

export const createProduct = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const {
      name,
      price,
      title,
      description,
      CategoryId,
      productImg,
      images,
      Discount,
      isTrending,
      stock,
      sizePricing,
      sizeChartImg,
      instructions,
    } = req.body;
    const imageList =
      Array.isArray(images) && images.length > 0
        ? images.map((u) => String(u).trim()).filter(Boolean)
        : productImg
        ? [String(productImg).trim()]
        : [];

    if (!name || price === undefined || !title || !description || !CategoryId || Discount === undefined || Discount === null) {
      return res.status(400).json({ message: "All fields are required." });
    }
    if (imageList.length < 1) {
      return res.status(400).json({ message: "At least 1 product image is required." });
    }
    if (imageList.length > 10) {
      return res.status(400).json({ message: "Maximum 10 images allowed per product." });
    }
    if (price <= 0) {
      return res.status(400).json({ message: "Price must be greater than 0." });
    }

    const product = await createProductService(
      name,
      price,
      title,
      description,
      CategoryId,
      imageList[0],
      Discount,
      isTrending,
      imageList,
      stock,
      { sizePricing, sizeChartImg, instructions }
    );

    if (emailQueue && redis.status === "ready") {
      emailQueue
        .add(
          "new-product",
          { productId: product.id },
          {
            attempts: 3,
            backoff: { type: "exponential", delay: 5000 },
            removeOnComplete: true,
            removeOnFail: false,
          }
        )
        .catch((queueErr) => {
          console.warn("Email queue add skipped:", queueErr.message);
        });
    }

    await invalidateProductCaches(product?.id, [CategoryId, product?.CategoryId]);
    return res.status(201).json({ message: "Product created successfully.", product });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to create product." });
  }
};

export const searchProductsController = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.trim() === "") {
      return res.status(400).json({ success: false, message: "Search query is required" });
    }

    const query = q.trim();
    const cacheKey = `search:${query.toLowerCase()}`;
    res.setHeader("Cache-Control", "public, max-age=20, stale-while-revalidate=40");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        count: memCached.length,
        products: memCached,
      });
    }

    const products = await searchProducts(query);
    fastCacheSet(cacheKey, products, 30_000);

    return res.status(200).json({
      success: true,
      source: "database",
      count: products.length,
      products,
    });
  } catch (error) {
    console.error("❌ Search products controller error:", error);
    return res.status(500).json({ success: false, message: "Failed to search products" });
  }
};

export const getProductSharePreview = async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `product:${id}`;
    let product = fastCacheGet(cacheKey);

    if (!product) {
      product = await getProductByIdService(id);
      if (product) fastCacheSet(cacheKey, product, 60_000);
    }

    const frontendBase = (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    const targetUrl = `${frontendBase}/product/${encodeURIComponent(id)}`;

    if (!product) {
      return res.redirect(targetUrl);
    }

    const price = Number(product.price) || 0;
    const discount = Number(product.Discount) || 0;
    const finalPrice = discount > 0 ? Math.round(price * (1 - discount / 100)) : price;

    const title = `${product.title || product.name} — Rs. ${finalPrice.toLocaleString()} | ShaAhm Collections`;
    const description =
      (product.description || "Shop exclusive bridal, party wear & designer dresses at ShaAhm Collections.").slice(0, 180);
    const image = product.productImg || `${frontendBase}/logo.webp`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=60");
    return res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlAttr(title)}</title>
  <meta name="description" content="${escapeHtmlAttr(description)}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="ShaAhm Collections" />
  <meta property="og:title" content="${escapeHtmlAttr(title)}" />
  <meta property="og:description" content="${escapeHtmlAttr(description)}" />
  <meta property="og:image" content="${escapeHtmlAttr(image)}" />
  <meta property="og:url" content="${escapeHtmlAttr(targetUrl)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtmlAttr(title)}" />
  <meta name="twitter:description" content="${escapeHtmlAttr(description)}" />
  <meta name="twitter:image" content="${escapeHtmlAttr(image)}" />
  <meta http-equiv="refresh" content="0;url=${escapeHtmlAttr(targetUrl)}" />
</head>
<body>
  <p>Redirecting to <a href="${escapeHtmlAttr(targetUrl)}">${escapeHtmlAttr(product.title || product.name)}</a>...</p>
  <script>window.location.replace(${JSON.stringify(targetUrl)});</script>
</body>
</html>`);
  } catch {
    const frontendBase = (process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
    return res.redirect(`${frontendBase}/product/${encodeURIComponent(req.params.id || "")}`);
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const cacheKey = `product:${id}`;
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Product retrieved successfully",
        data: memCached,
      });
    }

    const cachedProduct = await redis.get(cacheKey);
    if (cachedProduct) {
      const parsed = JSON.parse(cachedProduct);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Product retrieved successfully",
        data: parsed,
      });
    }

    const product = await getProductByIdService(id);
    fastCacheSet(cacheKey, product, 600_000);
    redis.set(cacheKey, JSON.stringify(product), "EX", 1800).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Product retrieved successfully",
      data: product,
    });
  } catch (error) {
    console.error("Error fetching single product:", error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Internal Server Error",
    });
  }
};

export const getAllProducts = async (req, res) => {
  try {
    const cacheKey = "products:all";
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Products retrieved successfully.",
        data: memCached,
      });
    }

    const cachedProducts = await redis.get(cacheKey);
    if (cachedProducts) {
      const parsed = JSON.parse(cachedProducts);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Products retrieved successfully.",
        data: parsed,
      });
    }

    const products = await getAllProductsService();
    fastCacheSet(cacheKey, products, 600_000);
    redis.set(cacheKey, JSON.stringify(products), "EX", 1800).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Products retrieved successfully.",
      data: products,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve products." });
  }
};

export const getStorefrontHome = async (req, res) => {
  try {
    const cacheKey = "storefront:home";
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30, stale-while-revalidate=120");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({ success: true, source: "memory", data: memCached });
    }

    const cachedHome = await redis.get(cacheKey);
    if (cachedHome) {
      const parsed = JSON.parse(cachedHome);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({ success: true, source: "redis", data: parsed });
    }

    const [categories, newArrivals, trending, topDiscounted] = await Promise.all([
      getAllCategoriesService(),
      getNewArrivalsService(),
      getTrendingProductsService(),
      getTopDiscountedProductsService(),
    ]);

    const payload = { categories, newArrivals, trending, topDiscounted };
    fastCacheSet(cacheKey, payload, 600_000);
    fastCacheSet("categories:all", categories, 600_000);
    fastCacheSet("products:new-arrivals", newArrivals, 600_000);
    fastCacheSet("products:trending", trending, 600_000);
    fastCacheSet("products:top-discounted", topDiscounted, 600_000);
    redis.set(cacheKey, JSON.stringify(payload), "EX", 1800).catch(() => {});

    return res.status(200).json({ success: true, source: "database", data: payload });
  } catch (error) {
    console.error("getStorefrontHome error:", error);
    return res.status(500).json({ success: false, message: "Failed to load storefront data." });
  }
};

export const getNewArrivals = async (req, res) => {
  try {
    const cacheKey = "products:new-arrivals";
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "New arrivals retrieved successfully",
        data: memCached,
      });
    }

    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      const parsed = JSON.parse(cachedData);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "New arrivals retrieved successfully",
        data: parsed,
      });
    }

    const newArrivals = await getNewArrivalsService();
    fastCacheSet(cacheKey, newArrivals, 600_000);
    redis.set(cacheKey, JSON.stringify(newArrivals), "EX", 1800).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "New arrivals retrieved successfully",
      data: newArrivals,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve new arrivals" });
  }
};

export const getTrendingProducts = async (req, res) => {
  try {
    const cacheKey = "products:trending";
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Trending products retrieved successfully",
        data: memCached,
      });
    }

    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      const parsed = JSON.parse(cachedData);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Trending products retrieved successfully",
        data: parsed,
      });
    }

    const trending = await getTrendingProductsService();
    fastCacheSet(cacheKey, trending, 600_000);
    redis.set(cacheKey, JSON.stringify(trending), "EX", 1800).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Trending products retrieved successfully",
      data: trending,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve trending products" });
  }
};

export const getTopDiscountedProducts = async (req, res) => {
  try {
    const cacheKey = "products:top-discounted";
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Top discounted products retrieved successfully",
        data: memCached,
      });
    }

    const cachedData = await redis.get(cacheKey);
    if (cachedData) {
      const parsed = JSON.parse(cachedData);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Top discounted products retrieved successfully",
        data: parsed,
      });
    }

    const topDiscounted = await getTopDiscountedProductsService();
    fastCacheSet(cacheKey, topDiscounted, 600_000);
    redis.set(cacheKey, JSON.stringify(topDiscounted), "EX", 1800).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Top discounted products retrieved successfully",
      data: topDiscounted,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve top discounted products" });
  }
};

export const updateProduct = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const previousProduct = await prisma.products.findUnique({
      where: { id },
      select: { stock: true, CategoryId: true },
    });

    const updated = await updateProductService(id, req.body);
    await invalidateProductCaches(id, [previousProduct?.CategoryId, updated?.CategoryId]);

    let notifiedAlerts = [];
    const prevStock = Number(previousProduct?.stock ?? 0);
    const nextStock = Number(updated?.stock ?? 0);
    if (prevStock <= 0 && nextStock > 0) {
      try {
        const pendingAlerts = await prisma.stockAlert.findMany({
          where: { productId: id, notified: false },
        });
        if (pendingAlerts.length > 0) {
          for (const alert of pendingAlerts) {
            if (alert.email) {
              await sendBackInStockEmail({
                toEmail: alert.email,
                productId: updated.id,
                productTitle: updated.title || updated.name,
                productImg: updated.productImg,
                price: updated.price,
                discount: updated.Discount,
                stock: nextStock,
              });
            }
          }
          await prisma.stockAlert.updateMany({
            where: { id: { in: pendingAlerts.map((a) => a.id) } },
            data: { notified: true, notifiedAt: new Date() },
          });
          notifiedAlerts = pendingAlerts.map((a) => ({
            id: a.id,
            email: a.email,
            whatsapp: a.whatsapp,
            channel: a.channel,
          }));
        }
      } catch (alertErr) {
        console.warn("Back-in-stock alert dispatch warning:", alertErr.message);
      }
    }

    return res.status(200).json({
      success: true,
      message:
        notifiedAlerts.length > 0
          ? `Product restocked! Back-in-stock alerts triggered for ${notifiedAlerts.length} subscriber(s).`
          : "Product updated successfully.",
      data: updated,
      notifiedAlerts,
    });
  } catch (error) {
    console.error("Error updating product:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to update product." });
  }
};

export const subscribeStockAlert = async (req, res) => {
  try {
    const { id } = req.params;
    const rawEmail = String(req.body?.email || "").trim().toLowerCase();
    const rawWhatsapp = String(req.body?.whatsapp || "").trim();
    const channel = String(req.body?.channel || (rawWhatsapp && !rawEmail ? "whatsapp" : "email")).toLowerCase();

    if (!rawEmail && !rawWhatsapp) {
      return res.status(400).json({
        success: false,
        message: "Please provide an Email address or WhatsApp number.",
      });
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    const cleanDigits = rawWhatsapp.replace(/\D/g, "");
    if (rawWhatsapp && cleanDigits.length < 10) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid WhatsApp number (e.g. 0300-1234567).",
      });
    }

    const product = await prisma.products.findUnique({
      where: { id },
      select: { id: true, title: true, name: true, stock: true },
    });
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found." });
    }

    const existing = await prisma.stockAlert.findFirst({
      where: {
        productId: id,
        notified: false,
        OR: [
          ...(rawEmail ? [{ email: rawEmail }] : []),
          ...(rawWhatsapp ? [{ whatsapp: rawWhatsapp }] : []),
        ],
      },
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        alreadySubscribed: true,
        message: "You are already on the priority alert list for this dress!",
      });
    }

    const alert = await prisma.stockAlert.create({
      data: {
        productId: id,
        email: rawEmail || null,
        whatsapp: rawWhatsapp || null,
        channel: rawEmail && rawWhatsapp ? "both" : channel,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Alert saved! We will notify you immediately when this dress is back in stock.",
      data: alert,
    });
  } catch (error) {
    console.error("Error subscribing stock alert:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save back-in-stock alert.",
    });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const deleted = await deleteProductService(id);
    await invalidateProductCaches(id, [deleted?.CategoryId]);

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
      data: deleted,
    });
  } catch (error) {
    console.error("Error deleting product:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to delete product." });
  }
};

export const toggleProductTrending = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const updated = await toggleProductTrendingService(id);
    await invalidateProductCaches(id, [updated?.CategoryId]);

    return res.status(200).json({
      success: true,
      message: updated.isTrending ? "Product marked as Trending!" : "Product removed from Trending.",
      data: updated,
    });
  } catch (error) {
    console.error("Error toggling trending:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to toggle trending." });
  }
};

