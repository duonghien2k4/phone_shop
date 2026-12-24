ALTER TYPE "AppointmentStatus" ADD VALUE 'NO_SHOW';
ALTER TYPE "StatusHistoryActorType" ADD VALUE 'ADMIN';

ALTER TABLE "appointment_slots"
ADD COLUMN "endAt" TIMESTAMP(3);

UPDATE "appointment_slots"
SET "endAt" = "startAt" + INTERVAL '30 minutes'
WHERE "endAt" IS NULL;

ALTER TABLE "appointment_slots"
ALTER COLUMN "endAt" SET NOT NULL;

ALTER TABLE "appointments"
ADD COLUMN "adminNote" TEXT,
ADD COLUMN "deletedAt" TIMESTAMP(3);

CREATE INDEX "appointments_deletedAt_idx" ON "appointments"("deletedAt");

CREATE TABLE "appointment_status_history" (
    "id" SERIAL NOT NULL,
    "appointmentId" INTEGER NOT NULL,
    "fromStatus" "AppointmentStatus",
    "toStatus" "AppointmentStatus" NOT NULL,
    "action" TEXT NOT NULL,
    "reason" TEXT,
    "actorId" INTEGER,
    "actorType" "StatusHistoryActorType" NOT NULL DEFAULT 'SYSTEM',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "appointment_status_history_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "appointment_status_history_appointmentId_createdAt_idx"
ON "appointment_status_history"("appointmentId", "createdAt");

ALTER TABLE "appointment_status_history"
ADD CONSTRAINT "appointment_status_history_appointmentId_fkey"
FOREIGN KEY ("appointmentId") REFERENCES "appointments"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
