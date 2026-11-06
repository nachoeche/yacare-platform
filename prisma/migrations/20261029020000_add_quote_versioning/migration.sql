CREATE TYPE "QuoteVersionTrigger" AS ENUM ('MANUAL', 'SENT', 'ACCEPTED');

ALTER TABLE "Quote" ADD COLUMN "frozenAt" TIMESTAMP(3);
UPDATE "Quote" SET "frozenAt" = COALESCE("updatedAt", "createdAt") WHERE "status" IN ('SENT', 'ACCEPTED');
CREATE INDEX "Quote_frozenAt_idx" ON "Quote"("frozenAt");

CREATE TABLE "QuoteVersion" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "trigger" "QuoteVersionTrigger" NOT NULL DEFAULT 'MANUAL',
    "statusSnapshot" "QuoteStatus" NOT NULL,
    "titleSnapshot" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "QuoteVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "QuoteVersion_quoteId_versionNumber_key" ON "QuoteVersion"("quoteId", "versionNumber");
CREATE INDEX "QuoteVersion_companyId_idx" ON "QuoteVersion"("companyId");
CREATE INDEX "QuoteVersion_quoteId_createdAt_idx" ON "QuoteVersion"("quoteId", "createdAt");
ALTER TABLE "QuoteVersion" ADD CONSTRAINT "QuoteVersion_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QuoteVersion" ADD CONSTRAINT "QuoteVersion_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
