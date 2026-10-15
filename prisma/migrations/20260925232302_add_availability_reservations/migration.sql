-- CreateEnum
CREATE TYPE "ResourceReleasePolicy" AS ENUM ('AUTO', 'MANUAL');

-- CreateEnum
CREATE TYPE "ProductReservationStatus" AS ENUM ('RESERVED', 'CONSUMED', 'RELEASED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ResourceReservationStatus" AS ENUM ('RESERVED', 'PENDING_RELEASE', 'RELEASED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Operation"
ADD COLUMN "confirmedAt" TIMESTAMP(3);

-- Preserve existing Resource quantity data
ALTER TABLE "Resource"
RENAME COLUMN "availableQuantity" TO "totalQuantity";

-- Add Resource release policy
ALTER TABLE "Resource"
ADD COLUMN "releasePolicy" "ResourceReleasePolicy" NOT NULL DEFAULT 'AUTO';

-- Existing resources without a quantity become one unit
UPDATE "Resource"
SET "totalQuantity" = 1
WHERE "totalQuantity" IS NULL;

-- Adjust quantity precision and constraints
ALTER TABLE "Resource"
ALTER COLUMN "totalQuantity" TYPE DECIMAL(12,3),
ALTER COLUMN "totalQuantity" SET DEFAULT 1,
ALTER COLUMN "totalQuantity" SET NOT NULL;

-- CreateTable
CREATE TABLE "ProductReservation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "status" "ProductReservationStatus" NOT NULL DEFAULT 'RESERVED',
    "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "consumedAt" TIMESTAMP(3),
    "releasedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductReservation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResourceReservation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "releasePolicy" "ResourceReleasePolicy" NOT NULL,
    "status" "ResourceReservationStatus" NOT NULL DEFAULT 'RESERVED',
    "reservedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "releasedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ResourceReservation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProductReservation_companyId_idx"
ON "ProductReservation"("companyId");

-- CreateIndex
CREATE INDEX "ProductReservation_catalogItemId_idx"
ON "ProductReservation"("catalogItemId");

-- CreateIndex
CREATE INDEX "ProductReservation_status_idx"
ON "ProductReservation"("status");

-- CreateIndex
CREATE INDEX "ProductReservation_reservedAt_idx"
ON "ProductReservation"("reservedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProductReservation_operationId_catalogItemId_key"
ON "ProductReservation"("operationId", "catalogItemId");

-- CreateIndex
CREATE INDEX "ResourceReservation_companyId_idx"
ON "ResourceReservation"("companyId");

-- CreateIndex
CREATE INDEX "ResourceReservation_resourceId_idx"
ON "ResourceReservation"("resourceId");

-- CreateIndex
CREATE INDEX "ResourceReservation_status_idx"
ON "ResourceReservation"("status");

-- CreateIndex
CREATE INDEX "ResourceReservation_startsAt_idx"
ON "ResourceReservation"("startsAt");

-- CreateIndex
CREATE INDEX "ResourceReservation_endsAt_idx"
ON "ResourceReservation"("endsAt");

-- CreateIndex
CREATE INDEX "ResourceReservation_resourceId_startsAt_endsAt_idx"
ON "ResourceReservation"("resourceId", "startsAt", "endsAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResourceReservation_operationId_resourceId_key"
ON "ResourceReservation"("operationId", "resourceId");

-- CreateIndex
CREATE INDEX "Operation_confirmedAt_idx"
ON "Operation"("confirmedAt");

-- CreateIndex
CREATE INDEX "Resource_releasePolicy_idx"
ON "Resource"("releasePolicy");

-- AddForeignKey
ALTER TABLE "ProductReservation"
ADD CONSTRAINT "ProductReservation_companyId_fkey"
FOREIGN KEY ("companyId")
REFERENCES "Company"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReservation"
ADD CONSTRAINT "ProductReservation_operationId_fkey"
FOREIGN KEY ("operationId")
REFERENCES "Operation"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProductReservation"
ADD CONSTRAINT "ProductReservation_catalogItemId_fkey"
FOREIGN KEY ("catalogItemId")
REFERENCES "CatalogItem"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceReservation"
ADD CONSTRAINT "ResourceReservation_companyId_fkey"
FOREIGN KEY ("companyId")
REFERENCES "Company"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceReservation"
ADD CONSTRAINT "ResourceReservation_operationId_fkey"
FOREIGN KEY ("operationId")
REFERENCES "Operation"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResourceReservation"
ADD CONSTRAINT "ResourceReservation_resourceId_fkey"
FOREIGN KEY ("resourceId")
REFERENCES "Resource"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;