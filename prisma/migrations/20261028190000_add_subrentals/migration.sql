-- CreateEnum
CREATE TYPE "SubrentalStatus" AS ENUM ('DRAFT', 'CONFIRMED', 'CANCELLED', 'COMPLETED');

-- CreateTable
CREATE TABLE "Subrental" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "operationId" TEXT,
    "providerName" TEXT NOT NULL,
    "quantity" DECIMAL(14,3) NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "totalCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "status" "SubrentalStatus" NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subrental_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Subrental_quantity_positive" CHECK ("quantity" > 0),
    CONSTRAINT "Subrental_total_cost_non_negative" CHECK ("totalCost" >= 0),
    CONSTRAINT "Subrental_valid_interval" CHECK ("endsAt" > "startsAt")
);

-- CreateIndex
CREATE INDEX "Subrental_companyId_idx" ON "Subrental"("companyId");
CREATE INDEX "Subrental_catalogItemId_idx" ON "Subrental"("catalogItemId");
CREATE INDEX "Subrental_operationId_idx" ON "Subrental"("operationId");
CREATE INDEX "Subrental_status_idx" ON "Subrental"("status");
CREATE INDEX "Subrental_startsAt_idx" ON "Subrental"("startsAt");
CREATE INDEX "Subrental_endsAt_idx" ON "Subrental"("endsAt");
CREATE INDEX "Subrental_availability_idx" ON "Subrental"("companyId", "catalogItemId", "status", "startsAt", "endsAt");

-- AddForeignKey
ALTER TABLE "Subrental" ADD CONSTRAINT "Subrental_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Subrental" ADD CONSTRAINT "Subrental_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Subrental" ADD CONSTRAINT "Subrental_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE SET NULL ON UPDATE CASCADE;
