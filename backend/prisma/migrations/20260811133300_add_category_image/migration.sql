/*
  Warnings:

  - A unique constraint covering the columns `[CategoryImg]` on the table `categories` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "CategoryImg" TEXT NOT NULL DEFAULT '';

-- CreateIndex
CREATE UNIQUE INDEX "categories_CategoryImg_key" ON "categories"("CategoryImg");
