CREATE TYPE "LogisticsStatus" AS ENUM ('PENDING', 'IN_PREPARATION', 'PREPARED');

ALTER TABLE "Operation"
ADD COLUMN "logisticsStatus" "LogisticsStatus" NOT NULL DEFAULT 'PENDING';

CREATE TABLE "LogisticsPreparationItem" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "operationId" TEXT NOT NULL,
  "catalogItemId" TEXT NOT NULL,
  "preparedQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "LogisticsPreparationItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "LogisticsPreparationItem_preparedQuantity_check" CHECK ("preparedQuantity" >= 0)
);

CREATE UNIQUE INDEX "LogisticsPreparationItem_operationId_catalogItemId_key"
ON "LogisticsPreparationItem"("operationId", "catalogItemId");
CREATE INDEX "LogisticsPreparationItem_companyId_idx" ON "LogisticsPreparationItem"("companyId");
CREATE INDEX "LogisticsPreparationItem_catalogItemId_idx" ON "LogisticsPreparationItem"("catalogItemId");
CREATE INDEX "Operation_logisticsStatus_idx" ON "Operation"("logisticsStatus");

ALTER TABLE "LogisticsPreparationItem"
ADD CONSTRAINT "LogisticsPreparationItem_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LogisticsPreparationItem"
ADD CONSTRAINT "LogisticsPreparationItem_operationId_fkey"
FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LogisticsPreparationItem"
ADD CONSTRAINT "LogisticsPreparationItem_catalogItemId_fkey"
FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
