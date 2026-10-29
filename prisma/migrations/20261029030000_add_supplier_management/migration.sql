CREATE TYPE "SupplierFiscalCondition" AS ENUM ('RESPONSABLE_INSCRIPTO', 'MONOTRIBUTO', 'EXENTO', 'CONSUMIDOR_FINAL', 'OTHER');
CREATE TYPE "SupplierClassification" AS ENUM ('GOODS', 'SERVICES', 'RENTAL', 'LOGISTICS', 'MIXED', 'OTHER');
CREATE TYPE "SupplierStatus" AS ENUM ('ACTIVE', 'INACTIVE');

CREATE TABLE "Supplier" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "legalName" TEXT NOT NULL,
  "tradeName" TEXT,
  "taxId" TEXT,
  "fiscalCondition" "SupplierFiscalCondition" NOT NULL DEFAULT 'OTHER',
  "classification" "SupplierClassification" NOT NULL DEFAULT 'OTHER',
  "status" "SupplierStatus" NOT NULL DEFAULT 'ACTIVE',
  "address" TEXT,
  "city" TEXT,
  "province" TEXT,
  "postalCode" TEXT,
  "country" TEXT DEFAULT 'Argentina',
  "bankName" TEXT,
  "bankAccountType" TEXT,
  "bankAccountNumber" TEXT,
  "bankCbu" TEXT,
  "bankAlias" TEXT,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupplierContact" (
  "id" TEXT NOT NULL,
  "supplierId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "role" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SupplierContact_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Subrental" ADD COLUMN "supplierId" TEXT;

CREATE UNIQUE INDEX "Supplier_companyId_taxId_key" ON "Supplier"("companyId", "taxId");
CREATE INDEX "Supplier_companyId_idx" ON "Supplier"("companyId");
CREATE INDEX "Supplier_legalName_idx" ON "Supplier"("legalName");
CREATE INDEX "Supplier_tradeName_idx" ON "Supplier"("tradeName");
CREATE INDEX "Supplier_classification_idx" ON "Supplier"("classification");
CREATE INDEX "Supplier_status_idx" ON "Supplier"("status");
CREATE INDEX "SupplierContact_supplierId_idx" ON "SupplierContact"("supplierId");
CREATE INDEX "SupplierContact_email_idx" ON "SupplierContact"("email");
CREATE INDEX "SupplierContact_phone_idx" ON "SupplierContact"("phone");
CREATE INDEX "Subrental_supplierId_idx" ON "Subrental"("supplierId");

ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SupplierContact" ADD CONSTRAINT "SupplierContact_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Subrental" ADD CONSTRAINT "Subrental_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "Permission" ("id", "key", "name", "description", "createdAt", "updatedAt") VALUES
  (gen_random_uuid()::text, 'suppliers.read', 'Ver proveedores', 'Consultar proveedores y contactos.', NOW(), NOW()),
  (gen_random_uuid()::text, 'suppliers.create', 'Crear proveedores', 'Crear proveedores y contactos.', NOW(), NOW()),
  (gen_random_uuid()::text, 'suppliers.update', 'Editar proveedores', 'Modificar proveedores, contactos y datos bancarios.', NOW(), NOW()),
  (gen_random_uuid()::text, 'suppliers.delete', 'Eliminar proveedores', 'Eliminar proveedores cuando no poseen historial asociado.', NOW(), NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId", "createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('suppliers.read','suppliers.create','suppliers.update','suppliers.delete')
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
