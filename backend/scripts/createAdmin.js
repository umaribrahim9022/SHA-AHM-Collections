// Creates an Admin account in MongoDB.
// Usage: node scripts/createAdmin.js
import "dotenv/config";
import prisma from "../config/db.js";
import bcrypt from "bcrypt";

const adminEmail = process.argv[2] || "admin@shaahm.com";
const adminPassword = process.argv[3] || "admin123";
const adminName = process.argv[4] || "ShaAhm Admin";

async function main() {
  const existing = await prisma.customer.findUnique({ where: { email: adminEmail } });

  const hashedPassword = await bcrypt.hash(adminPassword, 10);

  if (existing) {
    const updated = await prisma.customer.update({
      where: { email: adminEmail },
      data: { role: "Admin", isVerified: true, isActive: true, password: hashedPassword },
    });
    console.log(`✅ User ${adminEmail} updated to Admin successfully!`);
    console.log(`   Email:    ${adminEmail}`);
    console.log(`   Password: ${adminPassword}`);
    return;
  }

  const admin = await prisma.customer.create({
    data: {
      name: adminName,
      email: adminEmail,
      password: hashedPassword,
      role: "Admin",
      isVerified: true,
      isActive: true,
    },
  });

  console.log(`🎉 Admin created successfully!`);
  console.log(`   Email:    ${admin.email}`);
  console.log(`   Password: ${adminPassword}`);
  console.log(`   Role:     ${admin.role}`);
}

main()
  .catch((e) => {
    console.error("❌ Failed to create admin:", e.message);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

