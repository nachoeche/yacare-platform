CREATE TABLE "Currency" (
  "id" TEXT NOT NULL, "companyId" TEXT NOT NULL, "code" TEXT NOT NULL, "name" TEXT NOT NULL, "symbol" TEXT, "decimals" INTEGER NOT NULL DEFAULT 2, "isBase" BOOLEAN NOT NULL DEFAULT false, "isActive" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Currency_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ExchangeRate" (
  "id" TEXT NOT NULL, "companyId" TEXT NOT NULL, "currencyId" TEXT NOT NULL, "rateDate" DATE NOT NULL, "rate" DECIMAL(18,6) NOT NULL, "source" TEXT, "notes" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "ExchangeRate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Currency_companyId_code_key" ON "Currency"("companyId","code");
CREATE INDEX "Currency_companyId_isActive_idx" ON "Currency"("companyId","isActive");
CREATE INDEX "Currency_companyId_isBase_idx" ON "Currency"("companyId","isBase");
CREATE UNIQUE INDEX "ExchangeRate_currencyId_rateDate_key" ON "ExchangeRate"("currencyId","rateDate");
CREATE INDEX "ExchangeRate_companyId_rateDate_idx" ON "ExchangeRate"("companyId","rateDate");
CREATE INDEX "ExchangeRate_companyId_currencyId_rateDate_idx" ON "ExchangeRate"("companyId","currencyId","rateDate");
ALTER TABLE "Currency" ADD CONSTRAINT "Currency_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExchangeRate" ADD CONSTRAINT "ExchangeRate_currencyId_fkey" FOREIGN KEY ("currencyId") REFERENCES "Currency"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Quote" ADD COLUMN "exchangeRateSnapshot" DECIMAL(18,6), ADD COLUMN "exchangeRateDateSnapshot" DATE, ADD COLUMN "baseCurrencySnapshot" TEXT NOT NULL DEFAULT 'ARS';
ALTER TABLE "Expense" ADD COLUMN "exchangeRateSnapshot" DECIMAL(18,6), ADD COLUMN "exchangeRateDateSnapshot" DATE, ADD COLUMN "baseCurrencySnapshot" TEXT NOT NULL DEFAULT 'ARS';
ALTER TABLE "Invoice" ADD COLUMN "exchangeRateSnapshot" DECIMAL(18,6), ADD COLUMN "exchangeRateDateSnapshot" DATE, ADD COLUMN "baseCurrencySnapshot" TEXT NOT NULL DEFAULT 'ARS';
INSERT INTO "Currency" ("id","companyId","code","name","symbol","decimals","isBase","isActive","createdAt","updatedAt") SELECT gen_random_uuid()::text,c."id",'ARS','Peso argentino','$',2,true,true,NOW(),NOW() FROM "Company" c ON CONFLICT ("companyId","code") DO NOTHING;
INSERT INTO "Currency" ("id","companyId","code","name","symbol","decimals","isBase","isActive","createdAt","updatedAt") SELECT gen_random_uuid()::text,c."id",'USD','Dólar estadounidense','US$',2,false,true,NOW(),NOW() FROM "Company" c ON CONFLICT ("companyId","code") DO NOTHING;
UPDATE "Quote" SET "exchangeRateSnapshot"=1,"exchangeRateDateSnapshot"=COALESCE("pricingDate"::date,"createdAt"::date),"baseCurrencySnapshot"='ARS' WHERE UPPER("currency")='ARS' AND "exchangeRateSnapshot" IS NULL;
UPDATE "Expense" SET "exchangeRateSnapshot"=1,"exchangeRateDateSnapshot"="issueDate"::date,"baseCurrencySnapshot"='ARS' WHERE UPPER("currency")='ARS' AND "exchangeRateSnapshot" IS NULL;
UPDATE "Invoice" SET "exchangeRateSnapshot"=1,"exchangeRateDateSnapshot"=COALESCE("issueDate"::date,"createdAt"::date),"baseCurrencySnapshot"='ARS' WHERE UPPER("currency")='ARS' AND "exchangeRateSnapshot" IS NULL;
INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES (gen_random_uuid()::text,'currencies.read','Ver monedas','Consultar monedas y cotizaciones históricas',NOW(),NOW()),(gen_random_uuid()::text,'currencies.manage','Gestionar monedas','Crear monedas y registrar cotizaciones históricas',NOW(),NOW()) ON CONFLICT ("key") DO NOTHING;
INSERT INTO "RolePermission" ("roleId","permissionId","createdAt") SELECT r."id",p."id",NOW() FROM "Role" r JOIN "Permission" p ON p."key" IN ('currencies.read','currencies.manage') WHERE r."key" IN ('OWNER','ADMIN') ON CONFLICT DO NOTHING;
