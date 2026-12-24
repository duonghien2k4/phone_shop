ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "idempotencyKey" VARCHAR(128),
  ADD COLUMN IF NOT EXISTS "idempotencyRequestHash" VARCHAR(64);

CREATE UNIQUE INDEX IF NOT EXISTS "orders_userId_idempotencyKey_key"
  ON "orders"("userId", "idempotencyKey");
