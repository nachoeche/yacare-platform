CREATE TYPE "DeliveryNoteStatus" AS ENUM ('DRAFT', 'ISSUED', 'DELIVERED', 'VOIDED');

CREATE TABLE "DeliveryNote" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "operationId" TEXT NOT NULL,
  "sequenceNumber" INTEGER NOT NULL,
  "number" TEXT NOT NULL,
  "status" "DeliveryNoteStatus" NOT NULL DEFAULT 'ISSUED',
  "carrierName" TEXT,
  "notes" TEXT,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "voidedAt" TIMESTAMP(3),
  "voidReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DeliveryNote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeliveryNoteItem" (
  "id" TEXT NOT NULL,
  "deliveryNoteId" TEXT NOT NULL,
  "catalogItemId" TEXT,
  "nameSnapshot" TEXT NOT NULL,
  "unitSnapshot" TEXT,
  "operationalTypeSnapshot" "CatalogOperationalType",
  "quantity" DECIMAL(14,3) NOT NULL,
  "deliveredQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "ownedDeliveredQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "externalDeliveredQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DeliveryNoteItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Delivery" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "operationId" TEXT NOT NULL,
  "deliveryNoteId" TEXT NOT NULL,
  "deliveredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "responsibleName" TEXT NOT NULL,
  "carrierName" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Delivery_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "DeliveryNote_companyId_sequenceNumber_key" ON "DeliveryNote"("companyId", "sequenceNumber");
CREATE UNIQUE INDEX "DeliveryNote_companyId_number_key" ON "DeliveryNote"("companyId", "number");
CREATE INDEX "DeliveryNote_companyId_idx" ON "DeliveryNote"("companyId");
CREATE INDEX "DeliveryNote_operationId_idx" ON "DeliveryNote"("operationId");
CREATE INDEX "DeliveryNote_status_idx" ON "DeliveryNote"("status");
CREATE INDEX "DeliveryNote_issuedAt_idx" ON "DeliveryNote"("issuedAt");
CREATE INDEX "DeliveryNoteItem_deliveryNoteId_idx" ON "DeliveryNoteItem"("deliveryNoteId");
CREATE INDEX "DeliveryNoteItem_catalogItemId_idx" ON "DeliveryNoteItem"("catalogItemId");
CREATE UNIQUE INDEX "Delivery_deliveryNoteId_key" ON "Delivery"("deliveryNoteId");
CREATE INDEX "Delivery_companyId_idx" ON "Delivery"("companyId");
CREATE INDEX "Delivery_operationId_idx" ON "Delivery"("operationId");
CREATE INDEX "Delivery_deliveredAt_idx" ON "Delivery"("deliveredAt");

ALTER TABLE "DeliveryNote" ADD CONSTRAINT "DeliveryNote_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryNote" ADD CONSTRAINT "DeliveryNote_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES "DeliveryNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_deliveryNoteId_fkey" FOREIGN KEY ("deliveryNoteId") REFERENCES "DeliveryNote"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_quantity_positive" CHECK ("quantity" > 0);
ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_delivered_nonnegative" CHECK ("deliveredQuantity" >= 0);
ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_delivered_not_over_quantity" CHECK ("deliveredQuantity" <= "quantity");
ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_owned_nonnegative" CHECK ("ownedDeliveredQuantity" >= 0);
ALTER TABLE "DeliveryNoteItem" ADD CONSTRAINT "DeliveryNoteItem_external_nonnegative" CHECK ("externalDeliveredQuantity" >= 0);
