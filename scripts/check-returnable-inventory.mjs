import pg from "pg";
import crypto from "node:crypto";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  console.error("ERROR: DATABASE_URL is required.");
  process.exit(1);
}

const client = new Client({ connectionString });
const suffix = crypto.randomBytes(6).toString("hex");

try {
  await client.connect();
  console.log("OK: PostgreSQL connection established.");

  const tables = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('ReturnableInventoryBalance', 'ReturnableInventoryMovement')
  `);

  if (tables.rowCount !== 2) {
    throw new Error("Returnable inventory tables are incomplete.");
  }
  console.log("OK: Returnable inventory balance and movement tables exist.");

  const enumValues = await client.query(`
    SELECT t.typname, e.enumlabel
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname IN ('ReturnableInventoryState', 'ReturnableInventoryMovementType')
    ORDER BY t.typname, e.enumsortorder
  `);

  const states = enumValues.rows
    .filter((row) => row.typname === "ReturnableInventoryState")
    .map((row) => row.enumlabel);

  const movements = enumValues.rows
    .filter((row) => row.typname === "ReturnableInventoryMovementType")
    .map((row) => row.enumlabel);

  const expectedStates = [
    "WAREHOUSE",
    "PREPARED",
    "DELIVERED",
    "RETURNED",
    "DAMAGED",
    "IN_REPAIR",
    "LOST",
    "WRITTEN_OFF",
  ];

  const expectedMovements = [
    "INITIAL",
    "PURCHASE",
    "ADJUSTMENT",
    "DELIVERY",
    "RETURN",
    "DAMAGED_RETURN",
    "LOSS",
    "REPAIR",
    "WRITE_OFF",
  ];

  if (JSON.stringify(states) !== JSON.stringify(expectedStates)) {
    throw new Error(`Unexpected returnable states: ${states.join(", ")}`);
  }
  if (JSON.stringify(movements) !== JSON.stringify(expectedMovements)) {
    throw new Error(`Unexpected returnable movements: ${movements.join(", ")}`);
  }
  console.log("OK: Physical states and movement types are complete.");

  const negativeBalances = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "ReturnableInventoryBalance"
    WHERE "quantity" < 0
  `);
  if (negativeBalances.rows[0].count !== 0) {
    throw new Error("Negative returnable balances found.");
  }
  console.log("OK: Returnable balances are non-negative.");

  const invalidItems = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "ReturnableInventoryBalance" rib
    JOIN "CatalogItem" ci ON ci."id" = rib."catalogItemId"
    WHERE ci."operationalType" <> 'RETURNABLE'
       OR ci."companyId" <> rib."companyId"
  `);
  if (invalidItems.rows[0].count !== 0) {
    throw new Error("Returnable balances linked to invalid catalog items.");
  }
  console.log("OK: Physical balances are tenant-scoped and linked to RETURNABLE products.");

  const company = await client.query(`SELECT "id" FROM "Company" ORDER BY "createdAt" LIMIT 1`);
  if (company.rowCount === 0) {
    console.log("INFO: No company available; transactional smoke test skipped.");
  } else {
    const companyId = company.rows[0].id;
    const itemId = `check_returnable_${suffix}`;
    const balanceId = `check_rib_${suffix}`;
    const movementId = `check_rim_${suffix}`;

    await client.query("BEGIN");

    await client.query(
      `INSERT INTO "CatalogItem" (
        "id", "companyId", "type", "operationalType", "name", "trackStock", "isActive", "createdAt", "updatedAt"
      ) VALUES ($1, $2, 'PRODUCT', 'RETURNABLE', 'RBAC inventory smoke', TRUE, TRUE, NOW(), NOW())`,
      [itemId, companyId]
    );

    await client.query(
      `INSERT INTO "ReturnableInventoryBalance" (
        "id", "companyId", "catalogItemId", "state", "quantity", "createdAt", "updatedAt"
      ) VALUES ($1, $2, $3, 'WAREHOUSE', 10, NOW(), NOW())`,
      [balanceId, companyId, itemId]
    );

    await client.query(
      `INSERT INTO "ReturnableInventoryMovement" (
        "id", "companyId", "catalogItemId", "type", "quantity", "toState", "note", "createdAt"
      ) VALUES ($1, $2, $3, 'INITIAL', 10, 'WAREHOUSE', 'smoke', NOW())`,
      [movementId, companyId, itemId]
    );

    const check = await client.query(
      `SELECT "quantity"::text AS quantity
       FROM "ReturnableInventoryBalance"
       WHERE "catalogItemId" = $1 AND "state" = 'WAREHOUSE'`,
      [itemId]
    );

    if (Number(check.rows[0]?.quantity) !== 10) {
      throw new Error("Transactional returnable balance smoke test failed.");
    }

    await client.query("ROLLBACK");
    console.log("OK: Transactional returnable inventory smoke data rolled back.");
  }
} catch (error) {
  try {
    await client.query("ROLLBACK");
  } catch {}

  console.error("ERROR:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
