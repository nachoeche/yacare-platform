ALTER TABLE "ProductReservation"
ADD COLUMN "startsAt" TIMESTAMP(3),
ADD COLUMN "endsAt" TIMESTAMP(3);

UPDATE "ProductReservation" AS pr
SET
  "startsAt" = o."startsAt",
  "endsAt" = o."endsAt"
FROM "Operation" AS o
WHERE
  pr."operationId" = o."id"
  AND pr."status" = 'RESERVED'
  AND o."startsAt" IS NOT NULL
  AND o."endsAt" IS NOT NULL;

CREATE INDEX "ProductReservation_companyId_catalogItemId_status_startsAt_endsAt_idx"
ON "ProductReservation"("companyId", "catalogItemId", "status", "startsAt", "endsAt");
