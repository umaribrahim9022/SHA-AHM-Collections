-- CreateIndex
CREATE INDEX "customer_role_idx" ON "customer"("role");

-- CreateIndex
CREATE INDEX "orderitems_price_quantity_idx" ON "orderitems"("price", "quantity");
