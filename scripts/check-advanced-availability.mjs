import pg from "pg";
import crypto from "node:crypto";

const { Client } = pg;

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required.");
}

const suffix = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
const companyId = `adv_company_${suffix}`;
const catalogItemId = `adv_item_${suffix}`;
const operationA = `adv_op_a_${suffix}`;
const operationB = `adv_op_b_${suffix}`;
const operationC = `adv_op_c_${suffix}`;

const intervalA = {
  startsAt: new Date("2030-01-10T10:00:00.000Z"),
  endsAt: new Date("2030-01-12T10:00:00.000Z"),
};

const intervalC = {
  startsAt: new Date("2030-01-15T10:00:00.000Z"),
  endsAt: new Date("2030-01-17T10:00:00.000Z"),
};

function reservationId(operationId) {
  return `adv_res_${operationId}_${crypto.randomBytes(3).toString("hex")}`;
}

async function assertSchema(client) {
  const columns = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'ProductReservation'
      AND column_name IN ('startsAt', 'endsAt')
  `);

  const found = new Set(columns.rows.map((row) => row.column_name));

  if (!found.has("startsAt") || !found.has("endsAt")) {
    throw new Error("ProductReservation interval columns are missing.");
  }

  const indexes = await client.query(`
    SELECT
      i.relname AS index_name,
      json_agg(a.attname ORDER BY x.ordinality) AS columns
    FROM pg_class t
    JOIN pg_index ix
      ON t.oid = ix.indrelid
    JOIN pg_class i
      ON i.oid = ix.indexrelid
    JOIN LATERAL unnest(ix.indkey)
      WITH ORDINALITY AS x(attnum, ordinality)
      ON TRUE
    JOIN pg_attribute a
      ON a.attrelid = t.oid
     AND a.attnum = x.attnum
    JOIN pg_namespace n
      ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'ProductReservation'
    GROUP BY i.relname
  `);

  const expectedColumns = [
    "companyId",
    "catalogItemId",
    "status",
    "startsAt",
    "endsAt",
  ];

  const hasExpectedIndex = indexes.rows.some((row) => {
    if (!Array.isArray(row.columns)) {
      return false;
    }

    return (
      row.columns.length === expectedColumns.length &&
      row.columns.every(
        (column, index) => column === expectedColumns[index]
      )
    );
  });

  if (!hasExpectedIndex) {
    console.error("Indexes found on ProductReservation:");

    for (const row of indexes.rows) {
      const columns = Array.isArray(row.columns)
        ? row.columns
        : [String(row.columns)];

      console.error(`- ${row.index_name}: ${columns.join(", ")}`);
    }

    throw new Error(
      "Advanced availability reservation index is missing."
    );
  }
}

async function seed(client) {
  await client.query(
    `INSERT INTO "Company" ("id", "name", "slug", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, NOW(), NOW())`,
    [companyId, "Advanced availability smoke", `adv-${suffix}`]
  );

  await client.query(
    `INSERT INTO "CatalogItem" (
       "id", "companyId", "type", "operationalType", "name", "trackStock", "createdAt", "updatedAt"
     ) VALUES ($1, $2, 'PRODUCT', 'RETURNABLE', $3, TRUE, NOW(), NOW())`,
    [catalogItemId, companyId, "Returnable smoke item"]
  );

  await client.query(
    `INSERT INTO "StockMovement" (
       "id", "companyId", "catalogItemId", "type", "quantity", "createdAt"
     ) VALUES ($1, $2, $3, 'INITIAL', 100, NOW())`,
    [`adv_stock_${suffix}`, companyId, catalogItemId]
  );

  await client.query(
    `INSERT INTO "ReturnableInventoryBalance" (
       "id", "companyId", "catalogItemId", "state", "quantity", "createdAt", "updatedAt"
     ) VALUES ($1, $2, $3, 'WAREHOUSE', 100, NOW(), NOW())`,
    [`adv_balance_${suffix}`, companyId, catalogItemId]
  );

  for (const [id, name, interval] of [
    [operationA, "Concurrent A", intervalA],
    [operationB, "Concurrent B", intervalA],
    [operationC, "Non overlapping C", intervalC],
  ]) {
    await client.query(
      `INSERT INTO "Operation" (
         "id", "companyId", "name", "type", "origin", "status", "startsAt", "endsAt", "createdAt", "updatedAt"
       ) VALUES ($1, $2, $3, 'RENTAL', 'MANUAL', 'DRAFT', $4, $5, NOW(), NOW())`,
      [id, companyId, name, interval.startsAt, interval.endsAt]
    );
  }
}

async function attemptReservation(operationId, interval, quantity) {
  const client = new Client({ connectionString });
  await client.connect();

  try {
    await client.query("BEGIN");

    const key = `product:${companyId}:${catalogItemId}`;
    await client.query(
      "SELECT pg_advisory_xact_lock(hashtextextended($1, 0))",
      [key]
    );

    const current = await client.query(
      `SELECT COALESCE(SUM("quantity"), 0) AS reserved
       FROM "ProductReservation"
       WHERE "companyId" = $1
         AND "catalogItemId" = $2
         AND "status" = 'RESERVED'
         AND (
           "startsAt" IS NULL
           OR "endsAt" IS NULL
           OR ("startsAt" < $4 AND "endsAt" > $3)
         )`,
      [companyId, catalogItemId, interval.startsAt, interval.endsAt]
    );

    const reserved = Number(current.rows[0].reserved);
    const available = 100 - reserved;

    if (quantity > available) {
      await client.query("ROLLBACK");
      return false;
    }

    await client.query(
      `INSERT INTO "ProductReservation" (
         "id", "companyId", "operationId", "catalogItemId", "quantity", "status",
         "startsAt", "endsAt", "reservedAt", "createdAt", "updatedAt"
       ) VALUES ($1, $2, $3, $4, $5, 'RESERVED', $6, $7, NOW(), NOW(), NOW())`,
      [
        reservationId(operationId),
        companyId,
        operationId,
        catalogItemId,
        quantity,
        interval.startsAt,
        interval.endsAt,
      ]
    );

    await client.query("COMMIT");
    return true;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

const admin = new Client({ connectionString });
await admin.connect();

try {
  console.log("OK: PostgreSQL connection established.");
  await assertSchema(admin);
  console.log("OK: Product reservation intervals and index exist.");

  await seed(admin);

  const concurrent = await Promise.all([
    attemptReservation(operationA, intervalA, 80),
    attemptReservation(operationB, intervalA, 80),
  ]);

  if (concurrent.filter(Boolean).length !== 1) {
    throw new Error(
      `Concurrent overbooking protection failed: ${JSON.stringify(concurrent)}`
    );
  }

  const overlappingTotal = await admin.query(
    `SELECT COALESCE(SUM("quantity"), 0) AS total
     FROM "ProductReservation"
     WHERE "companyId" = $1
       AND "catalogItemId" = $2
       AND "status" = 'RESERVED'
       AND "startsAt" < $4
       AND "endsAt" > $3`,
    [companyId, catalogItemId, intervalA.startsAt, intervalA.endsAt]
  );

  if (Number(overlappingTotal.rows[0].total) !== 80) {
    throw new Error("Concurrent reservations exceeded physical capacity.");
  }

  console.log("OK: concurrent 80 + 80 over 100 cannot overbook.");

  const nonOverlapping = await attemptReservation(
    operationC,
    intervalC,
    80
  );

  if (!nonOverlapping) {
    throw new Error("Non-overlapping interval should reuse returnable capacity.");
  }

  console.log("OK: non-overlapping intervals can reuse returnable capacity.");
} finally {
  await admin
    .query(`DELETE FROM "Company" WHERE "id" = $1`, [companyId])
    .catch(() => {});
  await admin.end();
}

console.log("OK: advanced availability smoke data cleaned up.");