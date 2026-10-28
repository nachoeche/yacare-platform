import pg from "pg";
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });
const ok = (message) => console.log(`OK: ${message}`);
const assert = (condition, message) => { if (!condition) throw new Error(message); };

await client.connect();
ok("PostgreSQL connection established.");

try {
  const columns = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Operation'
      AND column_name IN ('deliveryAt', 'pickupAt', 'responsibleName')
  `);
  const names = new Set(columns.rows.map((row) => row.column_name));
  assert(names.has("deliveryAt") && names.has("pickupAt") && names.has("responsibleName"), "Operation agenda columns are missing.");
  ok("Operation contains planned delivery, pickup and responsible fields.");

  const eventTable = await client.query(`
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'AgendaEvent'
  `);
  assert(eventTable.rowCount === 0, "Agenda must not persist a duplicated AgendaEvent table.");
  ok("agenda remains a projection of Operations without duplicated event storage.");

  await client.query("BEGIN");
  const companyId = `agenda-check-${Date.now()}`;
  await client.query(`INSERT INTO "Company" (id, name, slug, "createdAt", "updatedAt") VALUES ($1, 'Agenda Check', $2, NOW(), NOW())`, [companyId, `agenda-check-${Date.now()}`]);

  const operationId = `${companyId}-operation`;
  await client.query(`
    INSERT INTO "Operation" (
      id, "companyId", name, type, origin, status, "logisticsStatus",
      "startsAt", "endsAt", "deliveryAt", "pickupAt", "responsibleName",
      "createdAt", "updatedAt"
    ) VALUES (
      $1, $2, 'Evento agenda', 'EVENT', 'MANUAL', 'PLANNED', 'PENDING',
      NOW() + INTERVAL '1 day', NOW() + INTERVAL '1 day 4 hours',
      NOW() + INTERVAL '20 hours', NOW() + INTERVAL '1 day 6 hours', 'Responsable QA',
      NOW(), NOW()
    )
  `, [operationId, companyId]);

  const row = await client.query(`SELECT "startsAt", "deliveryAt", "pickupAt", "responsibleName" FROM "Operation" WHERE id = $1`, [operationId]);
  assert(row.rowCount === 1, "Agenda smoke Operation was not created.");
  assert(row.rows[0].responsibleName === "Responsable QA", "Responsible snapshot was not persisted.");
  assert(row.rows[0].deliveryAt && row.rows[0].pickupAt, "Planned logistics dates were not persisted.");
  ok("Operation can persist source dates used by day/week/month agenda views.");

  const indexResult = await client.query(`
    SELECT indexname FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'Operation'
      AND indexname IN ('Operation_deliveryAt_idx', 'Operation_pickupAt_idx', 'Operation_responsibleName_idx')
  `);
  assert(indexResult.rowCount === 3, "Agenda indexes are missing.");
  ok("agenda query indexes exist.");

  await client.query("ROLLBACK");
  ok("operations agenda smoke data cleaned up.");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
