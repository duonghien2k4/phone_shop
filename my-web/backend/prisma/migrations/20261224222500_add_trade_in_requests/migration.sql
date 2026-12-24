CREATE TABLE "trade_in_requests" (
    "id" SERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "oldDevice" TEXT NOT NULL,
    "desiredDevice" TEXT NOT NULL,
    "estimatedPrice" DECIMAL(12,0) NOT NULL,
    "bonusSubsidy" DECIMAL(12,0) NOT NULL DEFAULT 0,
    "totalDeduction" DECIMAL(12,0) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'WAITING_INSPECTION',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "trade_in_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "trade_in_requests_code_key" ON "trade_in_requests"("code");
CREATE INDEX "trade_in_requests_status_createdAt_idx" ON "trade_in_requests"("status", "createdAt");
