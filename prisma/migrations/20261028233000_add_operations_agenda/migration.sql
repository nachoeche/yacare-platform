-- Operations agenda is a projection of Operation data.
-- No AgendaEvent table is created intentionally.
ALTER TABLE "Operation"
ADD COLUMN "deliveryAt" TIMESTAMP(3),
ADD COLUMN "pickupAt" TIMESTAMP(3),
ADD COLUMN "responsibleName" TEXT;

CREATE INDEX "Operation_deliveryAt_idx" ON "Operation"("deliveryAt");
CREATE INDEX "Operation_pickupAt_idx" ON "Operation"("pickupAt");
CREATE INDEX "Operation_responsibleName_idx" ON "Operation"("responsibleName");
