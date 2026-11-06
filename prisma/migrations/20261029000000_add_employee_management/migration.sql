CREATE TYPE "EmployeeStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'TERMINATED');
CREATE TYPE "EmploymentType" AS ENUM ('EMPLOYEE', 'CONTRACTOR', 'TEMPORARY', 'OTHER');

CREATE TABLE "Employee" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "resourceId" TEXT,
    "name" TEXT NOT NULL,
    "documentType" TEXT,
    "documentNumber" TEXT,
    "position" TEXT,
    "hireDate" TIMESTAMP(3),
    "terminationDate" TIMESTAMP(3),
    "employmentType" "EmploymentType" NOT NULL DEFAULT 'EMPLOYEE',
    "bankName" TEXT,
    "bankAccountType" TEXT,
    "bankAccountNumber" TEXT,
    "bankCbu" TEXT,
    "bankAlias" TEXT,
    "cost" DECIMAL(12,2),
    "status" "EmployeeStatus" NOT NULL DEFAULT 'ACTIVE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Employee_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EmployeeDocument" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT,
    "fileName" TEXT,
    "fileUrl" TEXT,
    "expiresAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EmployeeDocument_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Operation" ADD COLUMN "responsibleEmployeeId" TEXT;

CREATE UNIQUE INDEX "Employee_resourceId_key" ON "Employee"("resourceId");
CREATE UNIQUE INDEX "Employee_companyId_documentType_documentNumber_key" ON "Employee"("companyId", "documentType", "documentNumber");
CREATE INDEX "Employee_companyId_idx" ON "Employee"("companyId");
CREATE INDEX "Employee_name_idx" ON "Employee"("name");
CREATE INDEX "Employee_position_idx" ON "Employee"("position");
CREATE INDEX "Employee_status_idx" ON "Employee"("status");
CREATE INDEX "Employee_employmentType_idx" ON "Employee"("employmentType");
CREATE INDEX "EmployeeDocument_employeeId_idx" ON "EmployeeDocument"("employeeId");
CREATE INDEX "EmployeeDocument_expiresAt_idx" ON "EmployeeDocument"("expiresAt");
CREATE INDEX "Operation_responsibleEmployeeId_idx" ON "Operation"("responsibleEmployeeId");

ALTER TABLE "Employee" ADD CONSTRAINT "Employee_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "EmployeeDocument" ADD CONSTRAINT "EmployeeDocument_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_responsibleEmployeeId_fkey" FOREIGN KEY ("responsibleEmployeeId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Employee" ADD CONSTRAINT "Employee_cost_check" CHECK ("cost" IS NULL OR "cost" >= 0);
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_dates_check" CHECK ("terminationDate" IS NULL OR "hireDate" IS NULL OR "terminationDate" >= "hireDate");

WITH permissions(key, name, description) AS (
  VALUES
  ('employees.read','Ver empleados','Consultar empleados y legajos.'),
  ('employees.create','Crear empleados','Crear empleados y legajos.'),
  ('employees.update','Editar empleados','Modificar empleados, datos bancarios y documentación.'),
  ('employees.delete','Eliminar empleados','Eliminar empleados sin historial operativo relacionado.')
)
INSERT INTO "Permission" ("id","key","name","description","updatedAt")
SELECT 'perm_' || md5(key), key, name, description, CURRENT_TIMESTAMP FROM permissions
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" LIKE 'employees.%'
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
