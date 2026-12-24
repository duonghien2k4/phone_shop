ALTER TABLE "support_messages"
ADD COLUMN "isRecalled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "recalledAt" TIMESTAMP(3);
