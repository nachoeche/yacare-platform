CREATE TYPE "ExpenseProfitabilityType" AS ENUM ('DIRECT', 'LOGISTICS', 'EXCLUDED');

ALTER TABLE "Expense"
  ADD COLUMN "profitabilityType" "ExpenseProfitabilityType" NOT NULL DEFAULT 'DIRECT';

ALTER TABLE "RecurringExpense"
  ADD COLUMN "profitabilityType" "ExpenseProfitabilityType" NOT NULL DEFAULT 'DIRECT';

CREATE INDEX "Expense_companyId_operationId_profitabilityType_idx"
  ON "Expense"("companyId", "operationId", "profitabilityType");

INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt")
VALUES (
  gen_random_uuid()::text,
  'profitability.read',
  'Ver rentabilidad',
  'Consultar rentabilidad por operación, cliente, producto y período',
  NOW(),
  NOW()
)
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId","createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" = 'profitability.read'
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
