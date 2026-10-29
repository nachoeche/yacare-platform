CREATE TYPE "PaymentType" AS ENUM ('DEPOSIT', 'PARTIAL', 'FULL', 'FREIGHT', 'OTHER');
CREATE TYPE "PaymentStatus" AS ENUM ('REGISTERED', 'VOIDED');
CREATE TYPE "GuaranteeStatus" AS ENUM ('RECEIVED', 'REFUNDED', 'PARTIALLY_RETAINED', 'RETAINED');

CREATE TABLE "Payment" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "quoteId" TEXT,
  "operationId" TEXT,
  "type" "PaymentType" NOT NULL,
  "status" "PaymentStatus" NOT NULL DEFAULT 'REGISTERED',
  "amount" DECIMAL(14,2) NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "method" TEXT,
  "reference" TEXT,
  "notes" TEXT,
  "clientNameSnapshot" TEXT NOT NULL,
  "quoteTitleSnapshot" TEXT,
  "operationNameSnapshot" TEXT,
  "voidedAt" TIMESTAMP(3),
  "voidReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Payment_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Guarantee" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "clientId" TEXT NOT NULL,
  "quoteId" TEXT,
  "operationId" TEXT,
  "status" "GuaranteeStatus" NOT NULL DEFAULT 'RECEIVED',
  "amount" DECIMAL(14,2) NOT NULL,
  "retainedAmount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'ARS',
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "method" TEXT,
  "reference" TEXT,
  "notes" TEXT,
  "clientNameSnapshot" TEXT NOT NULL,
  "quoteTitleSnapshot" TEXT,
  "operationNameSnapshot" TEXT,
  "resolvedAt" TIMESTAMP(3),
  "resolutionNotes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Guarantee_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Payment_companyId_receivedAt_idx" ON "Payment"("companyId", "receivedAt");
CREATE INDEX "Payment_companyId_status_idx" ON "Payment"("companyId", "status");
CREATE INDEX "Payment_clientId_idx" ON "Payment"("clientId");
CREATE INDEX "Payment_quoteId_idx" ON "Payment"("quoteId");
CREATE INDEX "Payment_operationId_idx" ON "Payment"("operationId");
CREATE INDEX "Payment_type_idx" ON "Payment"("type");

CREATE INDEX "Guarantee_companyId_status_idx" ON "Guarantee"("companyId", "status");
CREATE INDEX "Guarantee_companyId_receivedAt_idx" ON "Guarantee"("companyId", "receivedAt");
CREATE INDEX "Guarantee_clientId_idx" ON "Guarantee"("clientId");
CREATE INDEX "Guarantee_quoteId_idx" ON "Guarantee"("quoteId");
CREATE INDEX "Guarantee_operationId_idx" ON "Guarantee"("operationId");

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Payment" ADD CONSTRAINT "Payment_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Guarantee" ADD CONSTRAINT "Guarantee_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Guarantee" ADD CONSTRAINT "Guarantee_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Guarantee" ADD CONSTRAINT "Guarantee_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Guarantee" ADD CONSTRAINT "Guarantee_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Payment" ADD CONSTRAINT "Payment_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "Guarantee" ADD CONSTRAINT "Guarantee_amount_positive" CHECK ("amount" > 0);
ALTER TABLE "Guarantee" ADD CONSTRAINT "Guarantee_retainedAmount_valid" CHECK ("retainedAmount" >= 0 AND "retainedAmount" <= "amount");

INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES
  (gen_random_uuid()::text,'payments.read','Ver cobros y garantías','Consultar cobros comerciales y garantías',NOW(),NOW()),
  (gen_random_uuid()::text,'payments.create','Registrar cobros','Registrar cobros comerciales',NOW(),NOW()),
  (gen_random_uuid()::text,'payments.void','Anular cobros','Anular cobros comerciales conservando trazabilidad',NOW(),NOW()),
  (gen_random_uuid()::text,'guarantees.manage','Gestionar garantías','Registrar y resolver garantías comerciales',NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId", "createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('payments.read','payments.create','payments.void','guarantees.manage')
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
