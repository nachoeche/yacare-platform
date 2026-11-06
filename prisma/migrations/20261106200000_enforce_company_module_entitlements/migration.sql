ALTER TABLE "CompanyModule"
ADD COLUMN "configVersion" INTEGER NOT NULL DEFAULT 1;

-- Existing companies predate effective entitlements. Preserve their current
-- behavior by enabling the complete stable module catalog during migration.
INSERT INTO "CompanyModule" ("id", "companyId", "key", "enabled", "configVersion", "createdAt", "updatedAt")
SELECT
  md5(c."id" || ':' || module_key || ':entitlement'),
  c."id",
  module_key,
  TRUE,
  1,
  CURRENT_TIMESTAMP,
  CURRENT_TIMESTAMP
FROM "Company" c
CROSS JOIN unnest(ARRAY[
  'clients',
  'catalog',
  'resources',
  'employees',
  'carriers',
  'suppliers',
  'purchasing',
  'expenses',
  'accounts_payable',
  'payments',
  'invoicing',
  'current_accounts',
  'currencies',
  'profitability',
  'reporting',
  'packs',
  'inventory',
  'pricing',
  'subrentals',
  'logistics',
  'delivery_notes',
  'returns',
  'agenda',
  'quotes',
  'operations'
]) AS module_key
WHERE NOT EXISTS (
  SELECT 1
  FROM "CompanyProvisioning" p
  WHERE p."companyId" = c."id"
    AND p."status" = 'SUCCEEDED'
)
ON CONFLICT ("companyId", "key") DO NOTHING;
