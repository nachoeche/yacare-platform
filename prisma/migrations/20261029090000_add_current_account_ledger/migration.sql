CREATE TYPE "AccountEntryType" AS ENUM ('INVOICE', 'PAYMENT', 'CREDIT', 'DEBIT', 'ADJUSTMENT', 'GUARANTEE');

CREATE TABLE "AccountEntry" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "type" "AccountEntryType" NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "entryDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "affectsBalance" BOOLEAN NOT NULL DEFAULT true,
  "description" TEXT,
  "reference" TEXT,
  "sourceType" TEXT,
  "sourceId" TEXT,
  "sourceKey" TEXT,
  "metadata" JSONB,
  "createdByUserId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AccountEntry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AccountEntry_sourceKey_key" ON "AccountEntry"("sourceKey");
CREATE INDEX "AccountEntry_companyId_clientId_entryDate_idx" ON "AccountEntry"("companyId", "clientId", "entryDate");
CREATE INDEX "AccountEntry_companyId_type_idx" ON "AccountEntry"("companyId", "type");
CREATE INDEX "AccountEntry_companyId_currency_idx" ON "AccountEntry"("companyId", "currency");
CREATE INDEX "AccountEntry_clientId_idx" ON "AccountEntry"("clientId");
CREATE INDEX "AccountEntry_sourceType_sourceId_idx" ON "AccountEntry"("sourceType", "sourceId");

ALTER TABLE "AccountEntry" ADD CONSTRAINT "AccountEntry_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AccountEntry" ADD CONSTRAINT "AccountEntry_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES
  (gen_random_uuid()::text,'current_accounts.read','Ver cuenta corriente','Consultar movimientos y saldo de cuenta corriente de clientes',NOW(),NOW()),
  (gen_random_uuid()::text,'current_accounts.adjust','Ajustar cuenta corriente','Registrar créditos, débitos y ajustes manuales auditables',NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId", "createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('current_accounts.read','current_accounts.adjust')
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;

-- Backfill issued invoices. Draft invoices never create customer debt.
INSERT INTO "AccountEntry" (
  "id","companyId","clientId","type","amount","currency","entryDate","affectsBalance",
  "description","reference","sourceType","sourceId","sourceKey","metadata","createdAt"
)
SELECT
  gen_random_uuid()::text,
  i."companyId",
  i."clientId",
  'INVOICE'::"AccountEntryType",
  i."totalAmount",
  i."currency",
  COALESCE(i."issueDate", i."createdAt"),
  true,
  'Factura ' || i."number",
  i."number",
  'Invoice',
  i."id",
  'invoice:issued:' || i."id",
  jsonb_build_object('invoiceId', i."id", 'number', i."number"),
  NOW()
FROM "Invoice" i
WHERE i."issueDate" IS NOT NULL
ON CONFLICT ("sourceKey") DO NOTHING;

-- Cancelled issued invoices reverse the original debt without deleting history.
INSERT INTO "AccountEntry" (
  "id","companyId","clientId","type","amount","currency","entryDate","affectsBalance",
  "description","reference","sourceType","sourceId","sourceKey","metadata","createdAt"
)
SELECT
  gen_random_uuid()::text,
  i."companyId",
  i."clientId",
  'ADJUSTMENT'::"AccountEntryType",
  -i."totalAmount",
  i."currency",
  COALESCE(i."cancelledAt", i."updatedAt"),
  true,
  'Reversión por cancelación de factura ' || i."number",
  i."number",
  'Invoice',
  i."id",
  'invoice:cancelled:' || i."id",
  jsonb_build_object('invoiceId', i."id", 'reason', i."cancellationReason", 'reversal', true),
  NOW()
FROM "Invoice" i
WHERE i."status" = 'CANCELLED' AND i."issueDate" IS NOT NULL
ON CONFLICT ("sourceKey") DO NOTHING;

-- Every commercial payment is represented historically; voided payments receive a reversal below.
INSERT INTO "AccountEntry" (
  "id","companyId","clientId","type","amount","currency","entryDate","affectsBalance",
  "description","reference","sourceType","sourceId","sourceKey","metadata","createdAt"
)
SELECT
  gen_random_uuid()::text,
  p."companyId",
  p."clientId",
  'PAYMENT'::"AccountEntryType",
  -p."amount",
  p."currency",
  p."receivedAt",
  true,
  'Cobro registrado',
  p."reference",
  'Payment',
  p."id",
  'payment:registered:' || p."id",
  jsonb_build_object('paymentId', p."id", 'invoiceId', p."invoiceId"),
  NOW()
FROM "Payment" p
ON CONFLICT ("sourceKey") DO NOTHING;

INSERT INTO "AccountEntry" (
  "id","companyId","clientId","type","amount","currency","entryDate","affectsBalance",
  "description","reference","sourceType","sourceId","sourceKey","metadata","createdAt"
)
SELECT
  gen_random_uuid()::text,
  p."companyId",
  p."clientId",
  'ADJUSTMENT'::"AccountEntryType",
  p."amount",
  p."currency",
  COALESCE(p."voidedAt", p."createdAt"),
  true,
  'Reversión de cobro anulado',
  p."reference",
  'Payment',
  p."id",
  'payment:voided:' || p."id",
  jsonb_build_object('paymentId', p."id", 'reason', p."voidReason", 'reversal', true),
  NOW()
FROM "Payment" p
WHERE p."status" = 'VOIDED'
ON CONFLICT ("sourceKey") DO NOTHING;

-- Guarantees are visible in the ledger but explicitly excluded from commercial balance.
INSERT INTO "AccountEntry" (
  "id","companyId","clientId","type","amount","currency","entryDate","affectsBalance",
  "description","reference","sourceType","sourceId","sourceKey","metadata","createdAt"
)
SELECT
  gen_random_uuid()::text,
  g."companyId",
  g."clientId",
  'GUARANTEE'::"AccountEntryType",
  g."amount",
  g."currency",
  g."receivedAt",
  false,
  'Garantía recibida',
  g."reference",
  'Guarantee',
  g."id",
  'guarantee:received:' || g."id",
  jsonb_build_object('guaranteeId', g."id", 'event', 'RECEIVED'),
  NOW()
FROM "Guarantee" g
ON CONFLICT ("sourceKey") DO NOTHING;

INSERT INTO "AccountEntry" (
  "id","companyId","clientId","type","amount","currency","entryDate","affectsBalance",
  "description","sourceType","sourceId","sourceKey","metadata","createdAt"
)
SELECT
  gen_random_uuid()::text,
  g."companyId",
  g."clientId",
  'GUARANTEE'::"AccountEntryType",
  0,
  g."currency",
  COALESCE(g."resolvedAt", g."updatedAt"),
  false,
  'Garantía resuelta: ' || g."status"::text,
  'Guarantee',
  g."id",
  'guarantee:resolved:' || g."id",
  jsonb_build_object('guaranteeId', g."id", 'event', g."status"::text, 'retainedAmount', g."retainedAmount", 'notes', g."resolutionNotes"),
  NOW()
FROM "Guarantee" g
WHERE g."status" <> 'RECEIVED'
ON CONFLICT ("sourceKey") DO NOTHING;
