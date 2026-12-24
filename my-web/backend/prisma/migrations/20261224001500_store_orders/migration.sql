CREATE TYPE "OrderSource" AS ENUM ('WEBSITE', 'STORE');

ALTER TYPE "PaymentMethod" ADD VALUE 'CASH';
ALTER TYPE "PaymentMethod" ADD VALUE 'CARD';

ALTER TABLE "orders"
ADD COLUMN "createdById" INTEGER,
ADD COLUMN "source" "OrderSource" NOT NULL DEFAULT 'WEBSITE',
ADD COLUMN "customerName" TEXT,
ADD COLUMN "customerPhone" TEXT,
ADD COLUMN "customerEmail" TEXT;

ALTER TABLE "orders"
ALTER COLUMN "userId" DROP NOT NULL;

CREATE INDEX "orders_source_createdAt_idx" ON "orders"("source", "createdAt");

ALTER TABLE "orders"
ADD CONSTRAINT "orders_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "users"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
