INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt")
VALUES (gen_random_uuid()::text,'reporting.read','Ver reportes','Consultar y exportar reportes autorizados de la empresa',NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId","permissionId","createdAt")
SELECT r."id",p."id",NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" = 'reporting.read'
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
