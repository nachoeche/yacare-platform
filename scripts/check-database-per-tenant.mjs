import pg from "pg";

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error("ERROR: DATABASE_URL is not defined.");
  process.exit(1);
}

const client = new Client({ connectionString: databaseUrl });

try {
  await client.connect();
  console.log("OK: PostgreSQL connection established.");

  const requiredTables = ["TenantConnection", "Subscription", "CompanyModule"];
  const tables = await client.query(
    `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = ANY($1::text[])`,
    [requiredTables]
  );
  const found = new Set(tables.rows.map((row) => row.table_name));
  for (const table of requiredTables) {
    if (!found.has(table)) throw new Error(`${table} table is missing.`);
  }
  console.log("OK: control-plane tenant tables exist.");

  const missingRegistry = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "Company" c
    LEFT JOIN "TenantConnection" tc ON tc."companyId" = c."id"
    WHERE tc."id" IS NULL
  `);
  if (missingRegistry.rows[0].count !== 0) {
    throw new Error(`${missingRegistry.rows[0].count} companies have no TenantConnection.`);
  }
  console.log("OK: every existing company has a TenantConnection.");

  const missingSubscription = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "Company" c
    LEFT JOIN "Subscription" s ON s."companyId" = c."id"
    WHERE s."id" IS NULL
  `);
  if (missingSubscription.rows[0].count !== 0) {
    throw new Error(`${missingSubscription.rows[0].count} companies have no Subscription.`);
  }
  console.log("OK: every existing company has a Subscription registry row.");

  const unsafeSecrets = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "TenantConnection"
    WHERE "secretRef" IS NOT NULL
      AND ("secretRef" LIKE 'postgres://%' OR "secretRef" LIKE 'postgresql://%')
  `);
  if (unsafeSecrets.rows[0].count !== 0) {
    throw new Error("Plain PostgreSQL URLs were found in TenantConnection.secretRef.");
  }
  console.log("OK: tenant registry contains no plaintext PostgreSQL URLs.");

  const invalidDedicated = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "TenantConnection"
    WHERE "mode" = 'DEDICATED_DATABASE'
      AND ("secretRef" IS NULL OR "secretRef" NOT LIKE 'env:%')
  `);
  if (invalidDedicated.rows[0].count !== 0) {
    throw new Error("A dedicated tenant has no supported secretRef.");
  }
  console.log("OK: dedicated tenant secret references are structurally valid.");

  const shared = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "TenantConnection"
    WHERE "mode" = 'SHARED_DATABASE' AND "status" = 'ACTIVE'
  `);
  console.log(`OK: ${shared.rows[0].count} active tenant(s) currently use SHARED_DATABASE mode.`);

  console.log("OK: database-per-tenant foundation checks passed.");
} catch (error) {
  console.error(`ERROR: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => undefined);
}
