import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import prisma from "../config/db.js";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import redis from "../config/redisClients.js";
import { fastCacheInvalidate } from "../utils/fastCache.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRODUCT_TITLE = "Medical-Grade Silicone Breast Form / Post-Mastectomy Prosthesis";

const PRODUCT_DESCRIPTION = `Restoring Confidence, Symmetry & Comfort Post-Surgery

Designed specifically for women recovering from breast cancer surgeries (mastectomy, partial mastectomy, or lumpectomy), our Medical-Grade Silicone Breast Form restores natural body balance and aesthetic symmetry.

Key Highlights:
• Surgical & Post-Mastectomy Care: Breast cancer surgery (Mastectomy / Lumpectomy) ke baad body ka natural balance aur silhouette bahal karne ke liye khas designed.
• Natural Weight & Balance: Body symmetry ko maintain karta hai taake shoulder aur spine par uneven bojh na paray aur natural contour milay.
• Medical-Grade Silicone: Ultra-soft, skin-safe, breathable, aur hypoallergenic material jo har qism ki sensitive skin ke liye munasib hai.
• Teardrop Ergonomic Shape: Chest wall ke mutabiq comfortable fit, pocket bras aur post-surgery mastectomy bras mein asani se fit hota hai.
• Durable & Washable: Water-resistant aur asani se mild soap se dhulne wala design.

Size & Discounted Pricing:
• Small (Sizes 2–4 | 150g–250g): Rs. 10,000 (Original Rs. 12,000)
• Medium (Sizes 5–8 | 300g–600g): Rs. 12,000 (Original Rs. 15,000)
• Large (Sizes 9–12 | 700g–1000g): Rs. 15,000 (Original Rs. 18,000)

Crafted from ultra-soft, premium medical-grade silicone, it naturally mimics the weight, drape, and texture of natural tissue, preventing shoulder strain and spinal imbalance caused by unilateral surgery. The flat, ergonomic back sits flush and comfortable against the chest wall or inside mastectomy bra pockets. Discreet, skin-safe, durable, and easy to maintain, it helps you move with natural confidence every day.`;

const DEFAULT_SILICON_PRICING = [
  {
    code: "Small",
    label: "Small",
    hint: "Sizes 2–4 (150g–250g)",
    originalPrice: 12000,
    finalPrice: 10000,
  },
  {
    code: "Medium",
    label: "Medium",
    hint: "Sizes 5–8 (300g–600g)",
    originalPrice: 15000,
    finalPrice: 12000,
  },
  {
    code: "Large",
    label: "Large",
    hint: "Sizes 9–12 (700g–1000g)",
    originalPrice: 18000,
    finalPrice: 15000,
  },
];

const DEFAULT_SILICON_INSTRUCTIONS = `Daily Cleaning: Wash gently with mild lukewarm soapy water and pat dry with a soft towel.
Compatible Fit: Designed for mastectomy pocket bras and supportive everyday bras.
Safe Storage: Store inside the provided cradle box when not in use to keep its natural contour intact.
Precaution: Keep away from sharp objects, pins, and direct heat.`;

const LOCAL_IMAGES = [
  "silicon-form-1.webp",
  "silicon-form-2.webp",
  "silicon-form-3.webp",
];

async function uploadOrFallback(filename) {
  const filePath = path.resolve(__dirname, "../../frontend/public/products", filename);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Image file not found: ${filePath}`);
  }

  if (isCloudinaryConfigured) {
    const res = await cloudinary.uploader.upload(filePath, {
      folder: process.env.CLOUDINARY_FOLDER || "shaahm",
      resource_type: "image",
      transformation: [{ quality: "auto", fetch_format: "webp" }],
    });
    return res.secure_url;
  }

  return `/products/${filename}`;
}

try {
  const category = await prisma.categories.findFirst({
    where: {
      OR: [
        { id: "cmxnruujh0002cdm86i82hvem" },
        { name: { contains: "Silicon" } },
      ],
    },
  });

  if (!category) {
    throw new Error("Silicon Forms category not found in database.");
  }

  const uploadedUrls = [];
  for (const imgName of LOCAL_IMAGES) {
    const url = await uploadOrFallback(imgName);
    uploadedUrls.push(url);
    console.log(`Image ready (${imgName}): ${url}`);
  }

  const chartUrl = await uploadOrFallback("silicon-size-chart.webp");
  console.log(`Chart image ready: ${chartUrl}`);

  const existing = await prisma.products.findFirst({
    where: {
      CategoryId: category.id,
      title: PRODUCT_TITLE,
    },
  });

  let savedProduct;
  if (existing) {
    savedProduct = await prisma.products.update({
      where: { id: existing.id },
      data: {
        name: PRODUCT_TITLE,
        title: PRODUCT_TITLE,
        description: PRODUCT_DESCRIPTION,
        price: 12000,
        Discount: 16.67,
        stock: 50,
        isTrending: true,
        productImg: uploadedUrls[0],
        images: uploadedUrls,
        sizePricing: DEFAULT_SILICON_PRICING,
        sizeChartImg: chartUrl,
        instructions: DEFAULT_SILICON_INSTRUCTIONS,
      },
    });
    console.log("Updated existing Silicon Breast Form product:", savedProduct.id);
  } else {
    savedProduct = await prisma.products.create({
      data: {
        name: PRODUCT_TITLE,
        title: PRODUCT_TITLE,
        description: PRODUCT_DESCRIPTION,
        price: 12000,
        Discount: 16.67,
        stock: 50,
        isTrending: true,
        CategoryId: category.id,
        productImg: uploadedUrls[0],
        images: uploadedUrls,
        sizePricing: DEFAULT_SILICON_PRICING,
        sizeChartImg: chartUrl,
        instructions: DEFAULT_SILICON_INSTRUCTIONS,
      },
    });
    console.log("Created Silicon Breast Form product:", savedProduct.id);
  }

  if (!category.CategoryImg || category.CategoryImg.includes("placehold.co")) {
    await prisma.categories.update({
      where: { id: category.id },
      data: { CategoryImg: uploadedUrls[0] },
    });
  }

  fastCacheInvalidate();
  await redis.del("categories:all", `products:category:${category.id}`, "products:all").catch(() => {});
  console.log("Done.");
} finally {
  await prisma.$disconnect();
  if (typeof redis.disconnect === "function") {
    redis.disconnect();
  }
}
