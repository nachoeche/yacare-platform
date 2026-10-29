import pg from "pg";
const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL no configurada.");
const db = new Client({ connectionString: url });
await db.connect();
try {
  await db.query("BEGIN");
  const tables = await db.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('Supplier','SupplierContact')`);
  if (tables.rowCount !== 2) throw new Error("Faltan tablas Supplier/SupplierContact.");
  const sub = await db.query(`SELECT column_name FROM information_schema.columns WHERE table_name='Subrental' AND column_name='supplierId'`);
  if (sub.rowCount !== 1) throw new Error("Falta Subrental.supplierId.");
  const perms = await db.query(`SELECT key FROM "Permission" WHERE key LIKE 'suppliers.%'`);
  if (perms.rowCount < 4) throw new Error("Faltan permisos suppliers.*");
  const company = await db.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES (gen_random_uuid()::text,'Supplier smoke','supplier-smoke-'||substr(md5(random()::text),1,8),NOW(),NOW()) RETURNING id`);
  const companyId = company.rows[0].id;
  const supplier = await db.query(`INSERT INTO "Supplier" (id,"companyId","legalName","taxId","fiscalCondition",classification,status,"createdAt","updatedAt") VALUES (gen_random_uuid()::text,$1,'Proveedor Smoke','30-12345678-9','RESPONSABLE_INSCRIPTO','RENTAL','ACTIVE',NOW(),NOW()) RETURNING id`,[companyId]);
  await db.query(`INSERT INTO "SupplierContact" (id,"supplierId",name,email,"isPrimary","createdAt","updatedAt") VALUES (gen_random_uuid()::text,$1,'Contacto Smoke','smoke@example.com',true,NOW(),NOW())`,[supplier.rows[0].id]);
  const check = await db.query(`SELECT s."legalName",count(c.id)::int contacts FROM "Supplier" s LEFT JOIN "SupplierContact" c ON c."supplierId"=s.id WHERE s.id=$1 GROUP BY s.id`,[supplier.rows[0].id]);
  if (check.rows[0]?.contacts !== 1) throw new Error("No se pudo validar contacto de proveedor.");
  console.log("Supplier management smoke check OK");
  await db.query("ROLLBACK");
} catch (e) {
  await db.query("ROLLBACK");
  throw e;
} finally { await db.end(); }
