ALTER TABLE "product_variants"
ADD COLUMN IF NOT EXISTS "purchasePrice" DECIMAL(12, 0);

ALTER TABLE "order_items"
ADD COLUMN IF NOT EXISTS "unitCostSnapshot" DECIMAL(12, 0);
