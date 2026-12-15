import "dotenv/config";
import prisma from "../config/db.js";

const CATEGORY_NAME = "Undergarments for Ladies";
const CATEGORY_DESC = "Comfortable everyday, seamless & bridal undergarments for ladies.";
const CATEGORY_IMG =
  "https://images.unsplash.com/photo-1616530940355-351fabd9524b?auto=format&fit=crop&w=800&q=80";

const DEMO_PRODUCTS = [
  {
    name: "Seamless Cotton Everyday Set",
    title: "Seamless Cotton Everyday Set",
    description: "Soft breathable pure cotton seamless ladies undergarment set for all-day comfort.",
    price: 1850,
    Discount: 10,
    isTrending: true,
    productImg:
      "https://images.unsplash.com/photo-1616530940355-351fabd9524b?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Bridal Satin Comfort Set",
    title: "Bridal Satin Comfort Set",
    description: "Delicate satin finish bridal undergarment set with smooth lining and supportive fit.",
    price: 3200,
    Discount: 15,
    isTrending: true,
    productImg:
      "https://images.unsplash.com/photo-1596462502278-27bfdc403348?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Soft Seamless Shapewear Slip",
    title: "Soft Seamless Shapewear Slip",
    description: "Lightweight invisible shapewear slip designed to wear smoothly under bridal & party dresses.",
    price: 2950,
    Discount: 12,
    isTrending: false,
    productImg:
      "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Breathable Cotton Camisole Pack",
    title: "Breathable Cotton Camisole Pack",
    description: "Ultra-soft stretchable cotton camisole ideal for daily casual and formal layering.",
    price: 1450,
    Discount: 0,
    isTrending: false,
    productImg:
      "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Floral Lace Comfort Set",
    title: "Floral Lace Comfort Set",
    description: "Elegant floral lace trim ladies undergarment set with gentle wire-free support.",
    price: 2400,
    Discount: 10,
    isTrending: false,
    productImg:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80",
  },
  {
    name: "Luxury Silk Feel Lounge Slip",
    title: "Luxury Silk Feel Lounge Slip",
    description: "Silky smooth ladies inner slip crafted for maximum comfort and effortless drape.",
    price: 2750,
    Discount: 20,
    isTrending: false,
    productImg:
      "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80",
  },
];

let category = await prisma.categories.findUnique({ where: { name: CATEGORY_NAME } });
if (!category) {
  category = await prisma.categories.create({
    data: {
      name: CATEGORY_NAME,
      description: CATEGORY_DESC,
      CategoryImg: CATEGORY_IMG,
    },
  });
  console.log(`Created category: ${category.name} (${category.id})`);
} else {
  console.log(`Category already exists: ${category.name} (${category.id})`);
}

let createdCount = 0;
for (const item of DEMO_PRODUCTS) {
  const existing = await prisma.products.findFirst({
    where: { title: item.title, CategoryId: category.id },
  });
  if (existing) continue;

  await prisma.products.create({
    data: {
      name: item.name,
      title: item.title,
      description: item.description,
      price: item.price,
      Discount: item.Discount,
      isTrending: item.isTrending,
      productImg: item.productImg,
      CategoryId: category.id,
    },
  });
  createdCount++;
}

console.log(`Seeded ${createdCount} products under "${CATEGORY_NAME}".`);
await prisma.$disconnect();
