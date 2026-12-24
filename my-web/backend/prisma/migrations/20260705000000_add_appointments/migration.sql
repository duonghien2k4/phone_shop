CREATE TYPE "AppointmentStatus" AS ENUM (
    'PENDING',
    'CONFIRMED',
    'CANCELLED',
    'COMPLETED'
);

CREATE TABLE "appointment_slots" (
    "id" SERIAL NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "bookedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointment_slots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "appointments" (
    "id" SERIAL NOT NULL,
    "appointmentCode" TEXT NOT NULL,
    "customerName" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "customerEmail" TEXT,
    "deviceModel" TEXT NOT NULL,
    "deviceCondition" TEXT,
    "customerNote" TEXT,
    "storeName" TEXT NOT NULL,
    "storeAddress" TEXT NOT NULL,
    "status" "AppointmentStatus" NOT NULL DEFAULT 'PENDING',
    "slotId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "appointment_slots_startAt_key" ON "appointment_slots"("startAt");
CREATE UNIQUE INDEX "appointments_appointmentCode_key" ON "appointments"("appointmentCode");
CREATE INDEX "appointments_status_createdAt_idx" ON "appointments"("status", "createdAt");
CREATE INDEX "appointments_slotId_idx" ON "appointments"("slotId");

ALTER TABLE "appointments"
ADD CONSTRAINT "appointments_slotId_fkey"
FOREIGN KEY ("slotId") REFERENCES "appointment_slots"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
