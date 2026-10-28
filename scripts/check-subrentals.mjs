import crypto from "node:crypto";
import pg from "pg";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required.");
}

const suffix = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
const companyId = `sub_company_${suffix}`;
const catalogItemId = `sub_item_${suffix}`;
const operationA = `sub_op_a_${suffix}`;
const operationB = `sub_op_b_${suffix}`;
const exclusiveSubrentalId = `sub_exclusive_${suffix}`;
const draftSubrentalId = `sub_draft_${suffix}`;
const balanceId = `sub_balance_${suffix}`;

const startsAt = new Date("2030-02-10T10:00:00.000Z");
const endsAt = new Date("2030-02-12T10:00:00.000Z");

async function assertSchema(client) {
  const table = await client.query(`
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'Subrental'
  `);

  if (table.rowCount !== 1) {
    throw new Error("Subrental table is missing.");
  }

  const columns = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'Subrental'
  `);

  const found = new Set(columns.rows.map((row) => row.column_name));
  for (const column of [
    "companyId",
    "catalogItemId",
    "operationId",
    "providerName",
    "quantity",
    "startsAt",
    "endsAt",
    "totalCost",
    "status",
  ]) {
    if (!found.has(column)) throw new Error(`Subrental.${column} is missing.`);
  }

  const index = await client.query(`
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'Subrental'
      AND indexname = 'Subrental_availability_idx'
  `);

  if (index.rowCount !== 1) {
    throw new Error("Subrental availability index is missing.");
  }
}

async function seed(client) {
  await client.query(
    `INSERT INTO "Company" ("id", "name", "slug", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, NOW(), NOW())`,
    [companyId, "Subrentals smoke", `sub-${suffix}`]
  );

  await client.query(
    `INSERT INTO "CatalogItem" (
      "id", "companyId", "type", "operationalType", "name", "trackStock", "createdAt", "updatedAt"
    ) VALUES ($1, $2, 'PRODUCT', 'RETURNABLE', $3, TRUE, NOW(), NOW())`,
    [catalogItemId, companyId, "Smoke returnable"]
  );

  for (const [id, name] of [[operationA, "Operation A"], [operationB, "Operation B"]]) {
    await client.query(
      `INSERT INTO "Operation" (
        "id", "companyId", "name", "type", "origin", "status", "startsAt", "endsAt", "createdAt", "updatedAt"
      ) VALUES ($1, $2, $3, 'RENTAL', 'MANUAL', 'DRAFT', $4, $5, NOW(), NOW())`,
      [id, companyId, name, startsAt, endsAt]
    );
  }

  await client.query(
    `INSERT INTO "ReturnableInventoryBalance" (
      "id", "companyId", "catalogItemId", "state", "quantity", "createdAt", "updatedAt"
    ) VALUES ($1, $2, $3, 'WAREHOUSE', 80, NOW(), NOW())`,
    [balanceId, companyId, catalogItemId]
  );

  await client.query(
    `INSERT INTO "Subrental" (
      "id", "companyId", "catalogItemId", "operationId", "providerName", "quantity",
      "startsAt", "endsAt", "totalCost", "status", "createdAt", "updatedAt"
    ) VALUES ($1, $2, $3, $4, 'Proveedor smoke', 40, $5, $6, 1000, 'CONFIRMED', NOW(), NOW())`,
    [exclusiveSubrentalId, companyId, catalogItemId, operationA, startsAt, endsAt]
  );

  await client.query(
    `INSERT INTO "Subrental" (
      "id", "companyId", "catalogItemId", "providerName", "quantity",
      "startsAt", "endsAt", "totalCost", "status", "createdAt", "updatedAt"
    ) VALUES ($1, $2, $3, 'Proveedor draft', 999, $4, $5, 0, 'DRAFT', NOW(), NOW())`,
    [draftSubrentalId, companyId, catalogItemId, startsAt, endsAt]
  );
}

async function availableForOperation(client, operationId) {
  const own = await client.query(
    `SELECT COALESCE(SUM("quantity"), 0) AS own
     FROM "ReturnableInventoryBalance"
     WHERE "companyId" = $1
       AND "catalogItemId" = $2
       AND "state" = 'WAREHOUSE'`,
    [companyId, catalogItemId]
  );

  const external = await client.query(
    `SELECT COALESCE(SUM("quantity"), 0) AS external
     FROM "Subrental"
     WHERE "companyId" = $1
       AND "catalogItemId" = $2
       AND "status" = 'CONFIRMED'
       AND "startsAt" < $4
       AND "endsAt" > $3
       AND ("operationId" IS NULL OR "operationId" = $5)`,
    [companyId, catalogItemId, startsAt, endsAt, operationId]
  );

  return Number(own.rows[0].own) + Number(external.rows[0].external);
}

const client = new Client({ connectionString });
await client.connect();

try {
  console.log("OK: PostgreSQL connection established.");
  await assertSchema(client);
  console.log("OK: Subrental schema and availability index exist.");

  await seed(client);

  const availableA = await availableForOperation(client, operationA);
  if (availableA !== 120) {
    throw new Error(`Expected 120 available for linked operation, got ${availableA}.`);
  }
  console.log("OK: 80 own + 40 confirmed subrental = 120 temporary availability.");

  const availableB = await availableForOperation(client, operationB);
  if (availableB !== 80) {
    throw new Error(`Operation-specific subrental leaked to another operation: ${availableB}.`);
  }
  console.log("OK: operation-linked subrental capacity does not leak to other operations.");

  let constraintRejected = false;
  try {
    await client.query(
      `INSERT INTO "Subrental" (
        "id", "companyId", "catalogItemId", "providerName", "quantity",
        "startsAt", "endsAt", "totalCost", "status", "createdAt", "updatedAt"
      ) VALUES ($1, $2, $3, 'Invalid', 0, $4, $5, 0, 'DRAFT', NOW(), NOW())`,
      [`sub_invalid_${suffix}`, companyId, catalogItemId, startsAt, endsAt]
    );
  } catch {
    constraintRejected = true;
  }

  if (!constraintRejected) {
    throw new Error("Subrental quantity integrity constraint did not reject zero quantity.");
  }
  console.log("OK: database integrity rejects invalid subrental quantity.");
} finally {
  await client.query(`DELETE FROM "Subrental" WHERE "companyId" = $1`, [companyId]).catch(() => {});
  await client.query(`DELETE FROM "Company" WHERE "id" = $1`, [companyId]).catch(() => {});
  await client.end();
}

console.log("OK: subrental smoke data cleaned up.");
