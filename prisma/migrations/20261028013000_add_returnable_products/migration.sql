-- Add operational behavior for catalog products without changing PRODUCT/SERVICE semantics.
CREATE TYPE "CatalogOperationalType" AS ENUM ('CONSUMABLE', 'RETURNABLE', 'NON_STOCK');

ALTER TABLE "CatalogItem"
ADD COLUMN "operationalType" "CatalogOperationalType";

ALTER TABLE "QuoteItem"
ADD COLUMN "operationalTypeSnapshot" "CatalogOperationalType";

ALTER TABLE "OperationItem"
ADD COLUMN "operationalTypeSnapshot" "CatalogOperationalType";

-- Existing products preserve their current behavior:
-- tracked products were consumable under the legacy lifecycle;
-- products without stock control become NON_STOCK.
UPDATE "CatalogItem"
SET "operationalType" = CASE
  WHEN "type" = 'PRODUCT' AND "trackStock" = TRUE THEN 'CONSUMABLE'::"CatalogOperationalType"
  WHEN "type" = 'PRODUCT' THEN 'NON_STOCK'::"CatalogOperationalType"
  ELSE NULL
END;

-- Preserve operational behavior in existing quote snapshots when a source item exists.
UPDATE "QuoteItem" qi
SET "operationalTypeSnapshot" = ci."operationalType"
FROM "CatalogItem" ci
WHERE qi."type" = 'PRODUCT'
  AND qi."sourceCatalogItemId" = ci."id";

-- Preserve behavior in existing operation snapshots. Prefer the quote snapshot,
-- then fall back to the current catalog source when needed.
UPDATE "OperationItem" oi
SET "operationalTypeSnapshot" = qi."operationalTypeSnapshot"
FROM "QuoteItem" qi
WHERE oi."type" = 'PRODUCT'
  AND oi."sourceQuoteItemId" = qi."id";

UPDATE "OperationItem" oi
SET "operationalTypeSnapshot" = ci."operationalType"
FROM "CatalogItem" ci
WHERE oi."type" = 'PRODUCT'
  AND oi."operationalTypeSnapshot" IS NULL
  AND oi."sourceCatalogItemId" = ci."id";

CREATE INDEX "CatalogItem_operationalType_idx" ON "CatalogItem"("operationalType");

-- Defense-in-depth constraints keep the operational dimension coherent.
ALTER TABLE "CatalogItem"
ADD CONSTRAINT "CatalogItem_operational_type_check" CHECK (
  ("type" = 'SERVICE' AND "operationalType" IS NULL AND "trackStock" = FALSE)
  OR
  ("type" = 'PRODUCT' AND "operationalType" IS NOT NULL
    AND (
      ("operationalType" = 'NON_STOCK' AND "trackStock" = FALSE)
      OR
      ("operationalType" IN ('CONSUMABLE', 'RETURNABLE') AND "trackStock" = TRUE)
    )
  )
);

ALTER TABLE "QuoteItem"
ADD CONSTRAINT "QuoteItem_operational_snapshot_check" CHECK (
  ("type" = 'PRODUCT' AND "operationalTypeSnapshot" IS NOT NULL)
  OR
  ("type" <> 'PRODUCT' AND "operationalTypeSnapshot" IS NULL)
);

ALTER TABLE "OperationItem"
ADD CONSTRAINT "OperationItem_operational_snapshot_check" CHECK (
  ("type" = 'PRODUCT' AND "operationalTypeSnapshot" IS NOT NULL)
  OR
  ("type" <> 'PRODUCT' AND "operationalTypeSnapshot" IS NULL)
);
