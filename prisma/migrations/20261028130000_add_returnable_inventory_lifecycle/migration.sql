CREATE TYPE "ReturnableInventoryState" AS ENUM (
  'WAREHOUSE',
  'PREPARED',
  'DELIVERED',
  'RETURNED',
  'DAMAGED',
  'IN_REPAIR',
  'LOST',
  'WRITTEN_OFF'
);

CREATE TYPE "ReturnableInventoryMovementType" AS ENUM (
  'INITIAL',
  'PURCHASE',
  'ADJUSTMENT',
  'DELIVERY',
  'RETURN',
  'DAMAGED_RETURN',
  'LOSS',
  'REPAIR',
  'WRITE_OFF'
);

CREATE TABLE "ReturnableInventoryBalance" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "catalogItemId" TEXT NOT NULL,
  "state" "ReturnableInventoryState" NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ReturnableInventoryBalance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ReturnableInventoryMovement" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "catalogItemId" TEXT NOT NULL,
  "operationId" TEXT,
  "type" "ReturnableInventoryMovementType" NOT NULL,
  "quantity" DECIMAL(14,3) NOT NULL,
  "fromState" "ReturnableInventoryState",
  "toState" "ReturnableInventoryState",
  "note" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "ReturnableInventoryMovement_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReturnableInventoryBalance_catalogItemId_state_key"
ON "ReturnableInventoryBalance"("catalogItemId", "state");

CREATE INDEX "ReturnableInventoryBalance_companyId_idx"
ON "ReturnableInventoryBalance"("companyId");

CREATE INDEX "ReturnableInventoryBalance_companyId_state_idx"
ON "ReturnableInventoryBalance"("companyId", "state");

CREATE INDEX "ReturnableInventoryBalance_catalogItemId_idx"
ON "ReturnableInventoryBalance"("catalogItemId");

CREATE INDEX "ReturnableInventoryMovement_companyId_idx"
ON "ReturnableInventoryMovement"("companyId");

CREATE INDEX "ReturnableInventoryMovement_catalogItemId_idx"
ON "ReturnableInventoryMovement"("catalogItemId");

CREATE INDEX "ReturnableInventoryMovement_operationId_idx"
ON "ReturnableInventoryMovement"("operationId");

CREATE INDEX "ReturnableInventoryMovement_type_idx"
ON "ReturnableInventoryMovement"("type");

CREATE INDEX "ReturnableInventoryMovement_createdAt_idx"
ON "ReturnableInventoryMovement"("createdAt");

ALTER TABLE "ReturnableInventoryBalance"
ADD CONSTRAINT "ReturnableInventoryBalance_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnableInventoryBalance"
ADD CONSTRAINT "ReturnableInventoryBalance_catalogItemId_fkey"
FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnableInventoryMovement"
ADD CONSTRAINT "ReturnableInventoryMovement_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReturnableInventoryMovement"
ADD CONSTRAINT "ReturnableInventoryMovement_catalogItemId_fkey"
FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ReturnableInventoryMovement"
ADD CONSTRAINT "ReturnableInventoryMovement_operationId_fkey"
FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ReturnableInventoryBalance"
ADD CONSTRAINT "ReturnableInventoryBalance_quantity_nonnegative_check"
CHECK ("quantity" >= 0);

ALTER TABLE "ReturnableInventoryMovement"
ADD CONSTRAINT "ReturnableInventoryMovement_quantity_positive_check"
CHECK ("quantity" > 0);

-- Backfill the current physical stock of existing RETURNABLE products into WAREHOUSE.
WITH returnable_stock AS (
  SELECT
    ci."id" AS "catalogItemId",
    ci."companyId" AS "companyId",
    COALESCE(SUM(sm."quantity"), 0) AS "quantity"
  FROM "CatalogItem" ci
  LEFT JOIN "StockMovement" sm ON sm."catalogItemId" = ci."id"
  WHERE ci."type" = 'PRODUCT'
    AND ci."operationalType" = 'RETURNABLE'
  GROUP BY ci."id", ci."companyId"
)
INSERT INTO "ReturnableInventoryBalance" (
  "id", "companyId", "catalogItemId", "state", "quantity", "createdAt", "updatedAt"
)
SELECT
  'rib_' || md5(rs."catalogItemId" || ':WAREHOUSE'),
  rs."companyId",
  rs."catalogItemId",
  'WAREHOUSE'::"ReturnableInventoryState",
  GREATEST(rs."quantity", 0),
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM returnable_stock rs;

WITH returnable_stock AS (
  SELECT
    ci."id" AS "catalogItemId",
    ci."companyId" AS "companyId",
    COALESCE(SUM(sm."quantity"), 0) AS "quantity"
  FROM "CatalogItem" ci
  LEFT JOIN "StockMovement" sm ON sm."catalogItemId" = ci."id"
  WHERE ci."type" = 'PRODUCT'
    AND ci."operationalType" = 'RETURNABLE'
  GROUP BY ci."id", ci."companyId"
)
INSERT INTO "ReturnableInventoryMovement" (
  "id", "companyId", "catalogItemId", "type", "quantity", "toState", "note", "metadata", "createdAt"
)
SELECT
  'rim_' || md5(rs."catalogItemId" || ':INITIAL'),
  rs."companyId",
  rs."catalogItemId",
  'INITIAL'::"ReturnableInventoryMovementType",
  rs."quantity",
  'WAREHOUSE'::"ReturnableInventoryState",
  'Backfill inicial del inventario retornable',
  jsonb_build_object('source', 'migration', 'schema', 'returnable-inventory-v1'),
  CURRENT_TIMESTAMP
FROM returnable_stock rs
WHERE rs."quantity" > 0;
