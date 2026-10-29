INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES
  (gen_random_uuid()::text,'accounts_payable.read','Ver cuentas por pagar','Consultar obligaciones pendientes, parciales, pagadas, vencidas y canceladas',NOW(),NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId", "createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" = 'accounts_payable.read'
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
