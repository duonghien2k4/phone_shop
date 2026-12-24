DO $$
BEGIN
  CREATE TYPE "InventoryAllocationStatus" AS ENUM ('RESERVED', 'COMMITTED', 'RELEASED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "inventories"
ADD COLUMN IF NOT EXISTS "reserved" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "orders"
ADD COLUMN IF NOT EXISTS "inventoryAllocationStatus" "InventoryAllocationStatus" NOT NULL DEFAULT 'COMMITTED';
