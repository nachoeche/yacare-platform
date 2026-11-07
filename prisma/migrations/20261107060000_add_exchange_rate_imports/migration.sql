CREATE TABLE "ExchangeRateImport" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "currencyId" TEXT NOT NULL,
  "rateDate" DATE NOT NULL,
  "provider" TEXT NOT NULL,
  "rate" DECIMAL(18,6) NOT NULL,
  "exchangeRateId" TEXT NOT NULL,
  "outcome" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ExchangeRateImport_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ExchangeRateImport_companyId_currencyId_rateDate_provider_key" ON "ExchangeRateImport"("companyId", "currencyId", "rateDate", "provider");
CREATE INDEX "ExchangeRateImport_companyId_createdAt_idx" ON "ExchangeRateImport"("companyId", "createdAt");
ALTER TABLE "ExchangeRateImport" ADD CONSTRAINT "ExchangeRateImport_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExchangeRateImport" ADD CONSTRAINT "ExchangeRateImport_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
