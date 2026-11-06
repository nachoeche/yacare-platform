-- P3.34 RBAC completeness: dedicated permissions for modules that previously
-- reused broader permissions from Catalog, Inventory or Operations.

INSERT INTO "Permission" ("id","key","name","description","createdAt","updatedAt") VALUES
  (gen_random_uuid()::text,'pricing.read','Ver tarifas','Permite consultar listas de precios, períodos y tarifas configuradas.',NOW(),NOW()),
  (gen_random_uuid()::text,'pricing.manage','Administrar tarifas','Permite crear y modificar listas, períodos y tarifas aplicables.',NOW(),NOW()),
  (gen_random_uuid()::text,'subrentals.read','Ver subalquileres','Permite consultar capacidad temporal contratada a terceros y sus estados.',NOW(),NOW()),
  (gen_random_uuid()::text,'subrentals.manage','Administrar subalquileres','Permite crear, editar, confirmar, cancelar y completar subalquileres.',NOW(),NOW()),
  (gen_random_uuid()::text,'logistics.read','Ver preparación logística','Permite consultar el avance de preparación de materiales por operación.',NOW(),NOW()),
  (gen_random_uuid()::text,'logistics.prepare','Preparar operaciones','Permite iniciar preparación y registrar cantidades preparadas.',NOW(),NOW()),
  (gen_random_uuid()::text,'delivery_notes.read','Ver remitos','Permite consultar remitos, entregas y sus documentos asociados.',NOW(),NOW()),
  (gen_random_uuid()::text,'delivery_notes.create','Generar remitos','Permite generar nuevos remitos desde operaciones habilitadas.',NOW(),NOW()),
  (gen_random_uuid()::text,'delivery_notes.update','Editar remitos','Permite modificar datos y cantidades de remitos antes de su entrega.',NOW(),NOW()),
  (gen_random_uuid()::text,'delivery_notes.confirm','Confirmar entregas','Permite confirmar la salida física de mercadería e impactar inventario.',NOW(),NOW()),
  (gen_random_uuid()::text,'delivery_notes.void','Anular remitos','Permite anular remitos emitidos cuando las reglas del sistema lo permiten.',NOW(),NOW()),
  (gen_random_uuid()::text,'returns.read','Ver devoluciones','Permite consultar devoluciones e inventario fuera de servicio.',NOW(),NOW()),
  (gen_random_uuid()::text,'returns.register','Registrar devoluciones','Permite registrar cantidades devueltas, dañadas o perdidas.',NOW(),NOW()),
  (gen_random_uuid()::text,'returns.manage','Gestionar daños y pérdidas','Permite iniciar reparaciones, reingresar unidades y dar bajas por pérdida.',NOW(),NOW()),
  (gen_random_uuid()::text,'agenda.read','Ver agenda operativa','Permite consultar la planificación de operaciones, entregas y retiros.',NOW(),NOW())
ON CONFLICT ("key") DO UPDATE SET
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "updatedAt" = NOW();

-- Preserve existing role behavior while making the new permissions independently
-- configurable after the migration. A role receives each dedicated permission
-- only when it previously had the broader permission that enabled the same action.
WITH mapping(new_key, old_key) AS (
  VALUES
    ('pricing.read','catalog.read'),
    ('pricing.manage','catalog.update'),
    ('subrentals.read','inventory.read'),
    ('subrentals.manage','inventory.adjust'),
    ('logistics.read','operations.read'),
    ('logistics.prepare','operations.update'),
    ('delivery_notes.read','operations.read'),
    ('delivery_notes.create','operations.update'),
    ('delivery_notes.update','operations.update'),
    ('delivery_notes.confirm','inventory.adjust'),
    ('delivery_notes.void','operations.update'),
    ('returns.read','operations.read'),
    ('returns.register','inventory.adjust'),
    ('returns.manage','inventory.adjust'),
    ('agenda.read','operations.read')
)
INSERT INTO "RolePermission" ("roleId","permissionId","createdAt")
SELECT DISTINCT rp."roleId", p_new."id", NOW()
FROM mapping m
JOIN "Permission" p_old ON p_old."key" = m.old_key
JOIN "Permission" p_new ON p_new."key" = m.new_key
JOIN "RolePermission" rp ON rp."permissionId" = p_old."id"
ON CONFLICT DO NOTHING;

-- OWNER is the immutable tenant super-role and must always receive the complete catalog.
INSERT INTO "RolePermission" ("roleId","permissionId","createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
CROSS JOIN "Permission" p
WHERE r."key" = 'OWNER'
ON CONFLICT DO NOTHING;
