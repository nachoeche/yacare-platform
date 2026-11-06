CREATE TYPE "DocumentEntityType" AS ENUM ('EMPLOYEE', 'EXPENSE');

CREATE TABLE "Document" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "entityType" "DocumentEntityType" NOT NULL,
  "entityId" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "uploadedBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Document_storageKey_key" ON "Document"("storageKey");
CREATE INDEX "Document_companyId_entityType_entityId_idx" ON "Document"("companyId", "entityType", "entityId");
CREATE INDEX "Document_companyId_createdAt_idx" ON "Document"("companyId", "createdAt");
CREATE INDEX "Document_uploadedBy_idx" ON "Document"("uploadedBy");

ALTER TABLE "Document" ADD CONSTRAINT "Document_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Document" ADD CONSTRAINT "Document_uploadedBy_fkey"
  FOREIGN KEY ("uploadedBy") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES
  (gen_random_uuid()::text,'documents.read','Ver documentos privados','Consultar y descargar documentos privados autorizados',NOW(),NOW()),
  (gen_random_uuid()::text,'documents.manage','Gestionar documentos privados','Subir y eliminar documentos privados autorizados',NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId","createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('documents.read','documents.manage')
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
