import "dotenv/config";
import prisma from "../config/db.js";

try {
  const columns = await prisma.$queryRaw`
    SELECT COLUMN_NAME
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer'
  `;
  const existingColumns = new Set(columns.map(({ COLUMN_NAME }) => COLUMN_NAME));

  if (!existingColumns.has("loyaltyPoints")) {
    await prisma.$executeRawUnsafe(
      "ALTER TABLE `customer` ADD COLUMN `loyaltyPoints` INTEGER NOT NULL DEFAULT 0"
    );
    console.log("Added customer.loyaltyPoints");
  }

  if (!existingColumns.has("referralCode")) {
    await prisma.$executeRawUnsafe(
      "ALTER TABLE `customer` ADD COLUMN `referralCode` VARCHAR(191) NULL"
    );
    console.log("Added customer.referralCode");
  }

  const referralIndexes = await prisma.$queryRaw`
    SELECT INDEX_NAME
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'customer'
      AND COLUMN_NAME = 'referralCode'
      AND NON_UNIQUE = 0
  `;

  if (referralIndexes.length === 0) {
    await prisma.$executeRawUnsafe(
      "CREATE UNIQUE INDEX `customer_referralCode_key` ON `customer` (`referralCode`)"
    );
    console.log("Added unique customer.referralCode index");
  }

  await prisma.customer.findUnique({
    where: { email: "__schema_probe__@invalid.local" },
  });
  console.log("Customer lookup schema check passed");
} finally {
  await prisma.$disconnect();
}