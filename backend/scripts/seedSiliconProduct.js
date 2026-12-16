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
      transformation: [{ quality: "auto", fetch_format: "auto" }],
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
      },
    });
    console.log("Created Silicon Breast Form product:", savedProduct.id);
  }

  // Also replace Silicon Forms placeholder category image if still using placehold.co
  if (!category.CategoryImg || category.CategoryImg.includes("placehold.co")) {
    await prisma.categories.update({
      where: { id: category.id },
      data: { CategoryImg: uploadedUrls[0] },
    });
    console.log("Updated Silicon Forms category thumbnail too.");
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

