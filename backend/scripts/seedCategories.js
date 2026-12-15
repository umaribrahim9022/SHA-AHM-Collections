// Seeds the 4 Sha Ahm Collections categories.
// Usage:  node scripts/seedCategories.js
// Replace the CategoryImg URLs later from the admin dashboard (Create Category) with real photos.
import "dotenv/config";
import prisma from "../config/db.js";

const PLACEHOLDER = (text) =>
  `https://placehold.co/600x750/f5e8de/b8893a?text=${encodeURIComponent(text)}`;

const categories = [
  { name: "Bridal Dresses", description: "Bridal lehengas, gowns and wedding dresses for your special day.", CategoryImg: PLACEHOLDER("Bridal Dresses") },
  { name: "Party Wear", description: "Elegant party wear and formal dresses for every occasion.", CategoryImg: PLACEHOLDER("Party Wear") },
  { name: "Silicon Forms", description: "Silicon breast forms / prosthetics in quality, comfortable materials.", CategoryImg: PLACEHOLDER("Silicon Forms") },
  { name: "Under Garments", description: "Comfortable, quality ladies under garments.", CategoryImg: PLACEHOLDER("Under Garments") },
];

for (const c of categories) {
  const exists = await prisma.categories.findUnique({ where: { name: c.name } });
  if (exists) { console.log(`skip (exists): ${c.name}`); continue; }
  await prisma.categories.create({ data: c });
  console.log(`created: ${c.name}`);
}
await prisma.$disconnect();
