import pg from "pg";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("ERROR: DATABASE_URL is required.");
  process.exit(1);
}

const client = new Client({ connectionString });

try {
  await client.connect();
  console.log("OK: PostgreSQL connection established.");

  const columns = await client.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (
        (table_name = 'CatalogItem' AND column_name = 'operationalType') OR
        (table_name = 'QuoteItem' AND column_name = 'operationalTypeSnapshot') OR
        (table_name = 'OperationItem' AND column_name = 'operationalTypeSnapshot')
      )
  `);

  if (columns.rowCount !== 3) {
    throw new Error("Operational type columns are incomplete.");
  }
  console.log("OK: Operational type and snapshot columns exist.");

  const invalidCatalog = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "CatalogItem"
    WHERE
      ("type" = 'PRODUCT' AND "operationalType" IS NULL)
      OR ("type" = 'SERVICE' AND "operationalType" IS NOT NULL)
      OR ("operationalType" = 'NON_STOCK' AND "trackStock" = TRUE)
      OR ("operationalType" IN ('CONSUMABLE', 'RETURNABLE') AND "trackStock" = FALSE)
  `);

  if (invalidCatalog.rows[0].count !== 0) {
    throw new Error(`Found ${invalidCatalog.rows[0].count} invalid catalog operational states.`);
  }
  console.log("OK: Catalog operational behavior is coherent with stock tracking.");

  const productCounts = await client.query(`
    SELECT "operationalType", COUNT(*)::int AS count
    FROM "CatalogItem"
    WHERE "type" = 'PRODUCT'
    GROUP BY "operationalType"
    ORDER BY "operationalType"
  `);

  for (const row of productCounts.rows) {
    console.log(`INFO: ${row.operationalType}: ${row.count} product(s).`);
  }

  const invalidQuoteSnapshots = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "QuoteItem"
    WHERE ("type" = 'PRODUCT') <> ("operationalTypeSnapshot" IS NOT NULL)
  `);
  if (invalidQuoteSnapshots.rows[0].count !== 0) {
    throw new Error("Invalid quote operational snapshots found.");
  }
  console.log("OK: Quote product snapshots preserve operational behavior.");

  const invalidOperationSnapshots = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "OperationItem"
    WHERE ("type" = 'PRODUCT') <> ("operationalTypeSnapshot" IS NOT NULL)
  `);
  if (invalidOperationSnapshots.rows[0].count !== 0) {
    throw new Error("Invalid operation operational snapshots found.");
  }
  console.log("OK: Operation product snapshots preserve operational behavior.");
} catch (error) {
  console.error("ERROR:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
