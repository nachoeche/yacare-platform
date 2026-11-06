-- RBAC foundation: granular permissions and company-scoped roles.
CREATE TABLE "Permission" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Permission_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "RolePermission" (
    "roleId" TEXT NOT NULL,
    "permissionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("roleId","permissionId")
);

CREATE TABLE "CompanyUserRole" (
    "companyUserId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CompanyUserRole_pkey" PRIMARY KEY ("companyUserId","roleId")
);

CREATE UNIQUE INDEX "Permission_key_key" ON "Permission"("key");
CREATE INDEX "Role_companyId_idx" ON "Role"("companyId");
CREATE UNIQUE INDEX "Role_companyId_key_key" ON "Role"("companyId", "key");
CREATE UNIQUE INDEX "Role_id_companyId_key" ON "Role"("id", "companyId");
CREATE UNIQUE INDEX "CompanyUser_id_companyId_key" ON "CompanyUser"("id", "companyId");
CREATE INDEX "RolePermission_permissionId_idx" ON "RolePermission"("permissionId");
CREATE INDEX "CompanyUserRole_roleId_companyId_idx" ON "CompanyUserRole"("roleId", "companyId");
CREATE INDEX "CompanyUserRole_companyId_idx" ON "CompanyUserRole"("companyId");

ALTER TABLE "Role" ADD CONSTRAINT "Role_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_permissionId_fkey" FOREIGN KEY ("permissionId") REFERENCES "Permission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompanyUserRole" ADD CONSTRAINT "CompanyUserRole_companyUserId_companyId_fkey" FOREIGN KEY ("companyUserId", "companyId") REFERENCES "CompanyUser"("id", "companyId") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CompanyUserRole" ADD CONSTRAINT "CompanyUserRole_roleId_companyId_fkey" FOREIGN KEY ("roleId", "companyId") REFERENCES "Role"("id", "companyId") ON DELETE CASCADE ON UPDATE CASCADE;

-- Seed the permission catalog using deterministic text IDs.
WITH permissions(key, name, description) AS (
  VALUES
  ('dashboard.read','Ver dashboard','Acceder al dashboard general de la empresa.'),
  ('clients.read','Ver clientes','Consultar clientes.'),
  ('clients.create','Crear clientes','Crear clientes.'),
  ('clients.update','Editar clientes','Modificar clientes.'),
  ('clients.delete','Eliminar clientes','Eliminar clientes cuando corresponda.'),
  ('catalog.read','Ver catálogo','Consultar productos, servicios y categorías.'),
  ('catalog.create','Crear catálogo','Crear productos, servicios y categorías.'),
  ('catalog.update','Editar catálogo','Modificar productos y servicios.'),
  ('catalog.delete','Eliminar catálogo','Eliminar elementos del catálogo.'),
  ('catalog.import','Importar catálogo','Ejecutar importaciones masivas de catálogo.'),
  ('resources.read','Ver recursos','Consultar recursos.'),
  ('resources.create','Crear recursos','Crear recursos.'),
  ('resources.update','Editar recursos','Modificar recursos.'),
  ('resources.delete','Eliminar recursos','Eliminar recursos.'),
  ('resources.import','Importar recursos','Ejecutar importaciones masivas de recursos.'),
  ('packs.read','Ver packs','Consultar packs.'),
  ('packs.create','Crear packs','Crear packs.'),
  ('packs.update','Editar packs','Modificar packs.'),
  ('packs.delete','Eliminar packs','Eliminar packs.'),
  ('inventory.read','Ver stock','Consultar stock y movimientos.'),
  ('inventory.adjust','Ajustar stock','Registrar movimientos y ajustes.'),
  ('quotes.read','Ver presupuestos','Consultar presupuestos.'),
  ('quotes.create','Crear presupuestos','Crear presupuestos.'),
  ('quotes.update','Editar presupuestos','Modificar presupuestos.'),
  ('quotes.delete','Eliminar presupuestos','Eliminar borradores.'),
  ('quotes.approve','Aprobar presupuestos','Cambiar estados comerciales sensibles.'),
  ('operations.read','Ver operaciones','Consultar operaciones.'),
  ('operations.create','Crear operaciones','Crear operaciones.'),
  ('operations.update','Editar operaciones','Modificar operaciones.'),
  ('operations.delete','Eliminar operaciones','Eliminar borradores.'),
  ('operations.confirm','Confirmar operaciones','Confirmar operaciones y afectar reservas.'),
  ('users.read','Ver usuarios','Consultar miembros e invitaciones.'),
  ('users.invite','Invitar usuarios','Crear, reenviar y revocar invitaciones.'),
  ('users.manage','Administrar usuarios','Activar y desactivar membresías.'),
  ('roles.read','Ver roles','Consultar roles y permisos.'),
  ('roles.manage','Administrar roles','Crear roles personalizados y asignaciones.')
)
INSERT INTO "Permission" ("id","key","name","description","updatedAt")
SELECT 'perm_' || md5(key), key, name, description, CURRENT_TIMESTAMP FROM permissions;

-- Create OWNER / ADMIN / MEMBER roles for every existing company.
INSERT INTO "Role" ("id","companyId","key","name","description","isSystem","updatedAt")
SELECT 'role_' || md5(c."id" || ':OWNER'), c."id", 'OWNER', 'Owner', 'Rol base Owner de Yacaré.', true, CURRENT_TIMESTAMP FROM "Company" c
UNION ALL
SELECT 'role_' || md5(c."id" || ':ADMIN'), c."id", 'ADMIN', 'Administrador', 'Rol base Administrador de Yacaré.', true, CURRENT_TIMESTAMP FROM "Company" c
UNION ALL
SELECT 'role_' || md5(c."id" || ':MEMBER'), c."id", 'MEMBER', 'Miembro', 'Rol base Miembro de Yacaré.', true, CURRENT_TIMESTAMP FROM "Company" c;

-- OWNER gets every permission.
INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id", p."id" FROM "Role" r CROSS JOIN "Permission" p WHERE r."key" = 'OWNER';

-- ADMIN gets every permission except role administration.
INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id", p."id" FROM "Role" r CROSS JOIN "Permission" p WHERE r."key" = 'ADMIN' AND p."key" <> 'roles.manage';

-- MEMBER keeps a useful operational baseline but no destructive/admin actions.
INSERT INTO "RolePermission" ("roleId","permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."key" IN (
  'dashboard.read','clients.read','clients.create','clients.update','catalog.read',
  'resources.read','packs.read','inventory.read','quotes.read','quotes.create','quotes.update',
  'operations.read','operations.create','operations.update'
)
WHERE r."key" = 'MEMBER';

-- Backfill each existing membership with its legacy base role.
INSERT INTO "CompanyUserRole" ("companyUserId","roleId","companyId")
SELECT cu."id", r."id", cu."companyId"
FROM "CompanyUser" cu
JOIN "Role" r ON r."companyId" = cu."companyId" AND r."key" = cu."role"::text;
