import pg from "pg";
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const table = await client.query(`SELECT to_regclass('public."Document"') AS name`);
  if (!table.rows[0]?.name) throw new Error("Falta la tabla Document.");
  const cols = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='Document'`);
  const names = new Set(cols.rows.map(r => r.column_name));
  for (const col of ['companyId','entityType','entityId','storageKey','mimeType','size','uploadedBy']) if (!names.has(col)) throw new Error(`Falta Document.${col}`);
  const perms = await client.query(`SELECT key FROM "Permission" WHERE key IN ('documents.read','documents.manage')`);
  if (perms.rowCount !== 2) throw new Error("Faltan permisos de documentos privados.");
  const enumValues = await client.query(`SELECT enumlabel FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='DocumentEntityType' ORDER BY enumsortorder`);
  const values = enumValues.rows.map(r=>r.enumlabel);
  for (const expected of ['EMPLOYEE','EXPENSE']) if (!values.includes(expected)) throw new Error(`Falta ${expected} en DocumentEntityType.`);
  console.log('OK private documents: Document + entity scope + RBAC permissions disponibles.');
} finally { await client.end(); }
