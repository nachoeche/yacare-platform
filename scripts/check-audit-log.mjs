import pg from "pg";

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("ERROR: DATABASE_URL is required.");
  process.exit(1);
}

const client = new Client({ connectionString: databaseUrl });

try {
  await client.connect();
  console.log("OK: PostgreSQL connection established.");

  const table = await client.query(`
    SELECT to_regclass('public."AuditLog"') AS name
  `);
  if (!table.rows[0]?.name) throw new Error("AuditLog table does not exist.");
  console.log("OK: AuditLog table exists.");

  const columns = await client.query(`
    SELECT column_name, data_type
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'AuditLog'
  `);
  const names = new Set(columns.rows.map((row) => row.column_name));
  for (const required of ["companyId", "userId", "action", "entityType", "entityId", "before", "after", "metadata", "createdAt"]) {
    if (!names.has(required)) throw new Error(`AuditLog.${required} is missing.`);
  }
  console.log("OK: AuditLog columns are complete.");

  await client.query("BEGIN");
  const id = `audit-check-${Date.now()}`;
  await client.query(
    `INSERT INTO "AuditLog" ("id", "action", "entityType", "entityId", "metadata") VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [id, "LOGIN", "AuditCheck", id, JSON.stringify({ source: "audit:check" })]
  );
  const inserted = await client.query(`SELECT "action", "metadata" FROM "AuditLog" WHERE "id" = $1`, [id]);
  if (inserted.rows[0]?.action !== "LOGIN") throw new Error("AuditLog insert/read failed.");
  console.log("OK: AuditLog accepts structured JSON metadata.");
  await client.query("ROLLBACK");
  console.log("OK: Audit smoke data rolled back; no test data was persisted.");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  console.error("ERROR:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
