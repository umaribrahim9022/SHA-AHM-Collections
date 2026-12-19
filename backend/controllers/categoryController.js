import redis from "../config/redisClients.js";
import { fastCacheGet, fastCacheSet, fastCacheInvalidate } from "../utils/fastCache.js";
import {
  createCategoryService,
  getAllCategoriesService,
  getProductsByCategoryIdService,
  updateCategoryService,
  deleteCategoryService,
} from "../services/CustomerServives.js";

export const createCategory = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { name, description, categoryImg } = req.body;
    if (!name || !description || !categoryImg) {
      return res.status(400).json({ message: "Name and description are required." });
    }

    const category = await createCategoryService(name, description, categoryImg);
    fastCacheInvalidate();
    await redis.del("categories:all", "storefront:home").catch(() => {});

    return res.status(201).json({ message: "Category created successfully.", category });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to create category." });
  }
};

export const getAllCategories = async (req, res) => {
  try {
    const cacheKey = "categories:all";
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Categories retrieved successfully.",
        data: memCached,
      });
    }

    const cachedCategories = await redis.get(cacheKey);
    if (cachedCategories) {
      const parsed = JSON.parse(cachedCategories);
      fastCacheSet(cacheKey, parsed, 120_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        message: "Categories retrieved successfully.",
        data: parsed,
      });
    }

    const categories = await getAllCategoriesService();
    fastCacheSet(cacheKey, categories, 120_000);
    redis.set(cacheKey, JSON.stringify(categories), "EX", 300).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      message: "Categories retrieved successfully.",
      data: categories,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ success: false, message: "Failed to retrieve categories." });
  }
};

export const getProductsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.body;
    if (!categoryId) {
      return res.status(400).json({ success: false, message: "categoryId is required in request body" });
    }

    const cacheKey = `products:category:${categoryId}`;
    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({ success: true, source: "memory", products: memCached });
    }

    const cachedProducts = await redis.get(cacheKey);
    if (cachedProducts) {
      const parsed = JSON.parse(cachedProducts);
      fastCacheSet(cacheKey, parsed, 60_000);
      return res.status(200).json({ success: true, source: "redis", products: parsed });
    }

    const products = await getProductsByCategoryIdService(categoryId);
    fastCacheSet(cacheKey, products, 60_000);
    redis.set(cacheKey, JSON.stringify(products), "EX", 300).catch(() => {});

    return res.status(200).json({ success: true, source: "database", products });
  } catch (error) {
    console.error("Error fetching products by category:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error fetching category products",
    });
  }
};

export const getCategoryProductsRest = async (req, res) => {
  try {
    const categoryId = req.params.id;
    if (!categoryId) {
      return res.status(400).json({ success: false, message: "Category ID is required." });
    }

    const cacheKey = `category:products:${categoryId}`;
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    const memCached = fastCacheGet(cacheKey);
    if (memCached) {
      return res.status(200).json({
        success: true,
        source: "memory",
        category: memCached.category,
        products: memCached.products,
        data: memCached.products,
      });
    }

    const redisCached = await redis.get(cacheKey);
    if (redisCached) {
      const parsed = JSON.parse(redisCached);
      fastCacheSet(cacheKey, parsed, 600_000);
      return res.status(200).json({
        success: true,
        source: "redis",
        category: parsed.category,
        products: parsed.products,
        data: parsed.products,
      });
    }

    const rawProducts = await getProductsByCategoryIdService(categoryId);
    const products = Array.isArray(rawProducts) ? rawProducts : rawProducts?.products || [];
    const cachedCats = fastCacheGet("categories:all");
    const category =
      rawProducts?.category ||
      products[0]?.category ||
      (Array.isArray(cachedCats) ? cachedCats.find((c) => c.id === categoryId) : null) ||
      null;

    const payload = { category, products };
    fastCacheSet(cacheKey, payload, 600_000);
    redis.set(cacheKey, JSON.stringify(payload), "EX", 1800).catch(() => {});

    return res.status(200).json({
      success: true,
      source: "database",
      category: payload.category,
      products: payload.products,
      data: payload.products,
    });
  } catch (error) {
    console.error("getCategoryProductsRest error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to retrieve category products.",
    });
  }
};

export const updateCategory = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const updated = await updateCategoryService(id, req.body);
    fastCacheInvalidate();

    await redis
      .del("categories:all", "storefront:home", `category:products:${id}`, `products:category:${id}`)
      .catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Category updated successfully.",
      data: updated,
    });
  } catch (error) {
    console.error("Error updating category:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to update category." });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    if (req.role !== "Admin") {
      return res.status(403).json({ success: false, message: "Access denied. Admins only." });
    }

    const { id } = req.params;
    const deleted = await deleteCategoryService(id);
    fastCacheInvalidate();

    await redis
      .del("categories:all", "storefront:home", `category:products:${id}`, `products:category:${id}`)
      .catch(() => {});

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully.",
      data: deleted,
    });
  } catch (error) {
    console.error("Error deleting category:", error);
    return res.status(500).json({ success: false, message: error.message || "Failed to delete category." });
  }
};

