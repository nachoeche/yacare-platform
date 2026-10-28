CREATE TYPE "ReturnInventorySource" AS ENUM ('OWNED', 'EXTERNAL');

CREATE TABLE "ReturnRecord" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "returnedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "responsibleName" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReturnRecord_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReturnRecordItem" (
    "id" TEXT NOT NULL,
    "returnRecordId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "source" "ReturnInventorySource" NOT NULL,
    "nameSnapshot" TEXT NOT NULL,
    "unitSnapshot" TEXT,
    "returnedOkQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "damagedQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "lostQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReturnRecordItem_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ReturnRecordItem_nonnegative_check" CHECK (
      "returnedOkQuantity" >= 0 AND "damagedQuantity" >= 0 AND "lostQuantity" >= 0
    ),
    CONSTRAINT "ReturnRecordItem_positive_total_check" CHECK (
      "returnedOkQuantity" + "damagedQuantity" + "lostQuantity" > 0
    )
);

CREATE INDEX "ReturnRecord_companyId_idx" ON "ReturnRecord"("companyId");
CREATE INDEX "ReturnRecord_operationId_idx" ON "ReturnRecord"("operationId");
CREATE INDEX "ReturnRecord_returnedAt_idx" ON "ReturnRecord"("returnedAt");
CREATE UNIQUE INDEX "ReturnRecordItem_returnRecordId_catalogItemId_source_key" ON "ReturnRecordItem"("returnRecordId", "catalogItemId", "source");
CREATE INDEX "ReturnRecordItem_catalogItemId_idx" ON "ReturnRecordItem"("catalogItemId");
CREATE INDEX "ReturnRecordItem_source_idx" ON "ReturnRecordItem"("source");

ALTER TABLE "ReturnRecord"
  ADD CONSTRAINT "ReturnRecord_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ReturnRecord_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ReturnRecordItem"
  ADD CONSTRAINT "ReturnRecordItem_returnRecordId_fkey" FOREIGN KEY ("returnRecordId") REFERENCES "ReturnRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "ReturnRecordItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
