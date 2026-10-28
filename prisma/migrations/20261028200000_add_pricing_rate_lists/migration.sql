-- CreateEnum
CREATE TYPE "PricingMode" AS ENUM ('PER_UNIT', 'PER_DAY', 'PER_PERSON', 'PER_SERVICE', 'FIXED');

-- CreateTable
CREATE TABLE "PriceList" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PriceList_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PricePeriod" (
  "id" TEXT NOT NULL,
  "priceListId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "startsAt" TIMESTAMP(3) NOT NULL,
  "endsAt" TIMESTAMP(3) NOT NULL,
  "priority" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PricePeriod_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PricePeriod_valid_interval" CHECK ("endsAt" > "startsAt")
);

CREATE TABLE "PriceListItem" (
  "id" TEXT NOT NULL,
  "priceListId" TEXT NOT NULL,
  "pricePeriodId" TEXT,
  "catalogItemId" TEXT,
  "resourceId" TEXT,
  "pricingMode" "PricingMode" NOT NULL DEFAULT 'PER_UNIT',
  "price" DECIMAL(12,2) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "PriceListItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "PriceListItem_positive_price" CHECK ("price" >= 0),
  CONSTRAINT "PriceListItem_exactly_one_target" CHECK ((("catalogItemId" IS NOT NULL)::int + ("resourceId" IS NOT NULL)::int) = 1)
);

ALTER TABLE "Quote" ADD COLUMN "priceListId" TEXT, ADD COLUMN "pricingDate" TIMESTAMP(3);
ALTER TABLE "QuoteItem" ADD COLUMN "pricingModeSnapshot" "PricingMode", ADD COLUMN "pricingMultiplierSnapshot" DECIMAL(12,3) NOT NULL DEFAULT 1, ADD COLUMN "priceListNameSnapshot" TEXT, ADD COLUMN "pricePeriodNameSnapshot" TEXT;

CREATE UNIQUE INDEX "PriceList_companyId_name_key" ON "PriceList"("companyId", "name");
CREATE INDEX "PriceList_companyId_isActive_idx" ON "PriceList"("companyId", "isActive");
CREATE INDEX "PriceList_companyId_isDefault_idx" ON "PriceList"("companyId", "isDefault");
CREATE INDEX "PricePeriod_priceListId_startsAt_endsAt_idx" ON "PricePeriod"("priceListId", "startsAt", "endsAt");
CREATE INDEX "PricePeriod_priceListId_isActive_priority_idx" ON "PricePeriod"("priceListId", "isActive", "priority");
CREATE INDEX "PriceListItem_priceListId_pricePeriodId_idx" ON "PriceListItem"("priceListId", "pricePeriodId");
CREATE INDEX "PriceListItem_catalogItemId_idx" ON "PriceListItem"("catalogItemId");
CREATE INDEX "PriceListItem_resourceId_idx" ON "PriceListItem"("resourceId");
CREATE INDEX "Quote_priceListId_idx" ON "Quote"("priceListId");

ALTER TABLE "PriceList" ADD CONSTRAINT "PriceList_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PricePeriod" ADD CONSTRAINT "PricePeriod_priceListId_fkey" FOREIGN KEY ("priceListId") REFERENCES "PriceList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_priceListId_fkey" FOREIGN KEY ("priceListId") REFERENCES "PriceList"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_pricePeriodId_fkey" FOREIGN KEY ("pricePeriodId") REFERENCES "PricePeriod"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PriceListItem" ADD CONSTRAINT "PriceListItem_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Quote" ADD CONSTRAINT "Quote_priceListId_fkey" FOREIGN KEY ("priceListId") REFERENCES "PriceList"("id") ON DELETE SET NULL ON UPDATE CASCADE;
