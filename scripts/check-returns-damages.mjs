import pg from "pg";
import crypto from "crypto";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const suffix = crypto.randomBytes(6).toString("hex");
const ids = {
  company: `returns_company_${suffix}`,
  item: `returns_item_${suffix}`,
  operation: `returns_operation_${suffix}`,
  note: `returns_note_${suffix}`,
  noteItem: `returns_note_item_${suffix}`,
  record: `returns_record_${suffix}`,
  recordItem: `returns_record_item_${suffix}`,
};

const client = new Client({ connectionString });

async function assertSchema() {
  const tables = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('ReturnRecord', 'ReturnRecordItem')
  `);
  const found = new Set(tables.rows.map((row) => row.table_name));
  if (!found.has("ReturnRecord") || !found.has("ReturnRecordItem")) {
    throw new Error("Return tables are missing.");
  }

  const enumValues = await client.query(`
    SELECT e.enumlabel
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'ReturnInventorySource'
    ORDER BY e.enumsortorder
  `);
  const values = enumValues.rows.map((row) => row.enumlabel);
  if (values.join(",") !== "OWNED,EXTERNAL") {
    throw new Error(`Unexpected ReturnInventorySource values: ${values.join(",")}`);
  }
}

try {
  await client.connect();
  console.log("OK: PostgreSQL connection established.");
  await assertSchema();
  console.log("OK: return records and inventory source enum exist.");

  await client.query("BEGIN");

  await client.query(
    `INSERT INTO "Company" ("id", "name", "slug", "createdAt", "updatedAt") VALUES ($1, $2, $3, NOW(), NOW())`,
    [ids.company, "Returns Smoke", `returns-${suffix}`]
  );
  await client.query(
    `INSERT INTO "CatalogItem" ("id", "companyId", "type", "operationalType", "name", "trackStock", "isActive", "createdAt", "updatedAt")
     VALUES ($1, $2, 'PRODUCT', 'RETURNABLE', 'Smoke Chair', TRUE, TRUE, NOW(), NOW())`,
    [ids.item, ids.company]
  );
  await client.query(
    `INSERT INTO "Operation" ("id", "companyId", "name", "type", "origin", "status", "logisticsStatus", "confirmedAt", "createdAt", "updatedAt")
     VALUES ($1, $2, 'Smoke Operation', 'RENTAL', 'MANUAL', 'PLANNED', 'PREPARED', NOW(), NOW(), NOW())`,
    [ids.operation, ids.company]
  );
  await client.query(
    `INSERT INTO "DeliveryNote" ("id", "companyId", "operationId", "sequenceNumber", "number", "status", "issuedAt", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 1, 'R-SMOKE', 'DELIVERED', NOW(), NOW(), NOW())`,
    [ids.note, ids.company, ids.operation]
  );
  await client.query(
    `INSERT INTO "DeliveryNoteItem" ("id", "deliveryNoteId", "catalogItemId", "nameSnapshot", "operationalTypeSnapshot", "quantity", "deliveredQuantity", "ownedDeliveredQuantity", "externalDeliveredQuantity", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'Smoke Chair', 'RETURNABLE', 10, 10, 10, 0, NOW(), NOW())`,
    [ids.noteItem, ids.note, ids.item]
  );
  await client.query(
    `INSERT INTO "ReturnableInventoryBalance" ("id", "companyId", "catalogItemId", "state", "quantity", "createdAt", "updatedAt")
     VALUES
       ($1, $2, $3, 'DELIVERED', 10, NOW(), NOW()),
       ($4, $2, $3, 'WAREHOUSE', 0, NOW(), NOW()),
       ($5, $2, $3, 'DAMAGED', 0, NOW(), NOW()),
       ($6, $2, $3, 'LOST', 0, NOW(), NOW())`,
    [`bal_del_${suffix}`, ids.company, ids.item, `bal_wh_${suffix}`, `bal_dmg_${suffix}`, `bal_lost_${suffix}`]
  );

  await client.query(
    `INSERT INTO "ReturnRecord" ("id", "companyId", "operationId", "responsibleName", "returnedAt", "createdAt")
     VALUES ($1, $2, $3, 'Smoke User', NOW(), NOW())`,
    [ids.record, ids.company, ids.operation]
  );
  await client.query(
    `INSERT INTO "ReturnRecordItem" ("id", "returnRecordId", "catalogItemId", "source", "nameSnapshot", "returnedOkQuantity", "damagedQuantity", "lostQuantity", "createdAt")
     VALUES ($1, $2, $3, 'OWNED', 'Smoke Chair', 4, 2, 1, NOW())`,
    [ids.recordItem, ids.record, ids.item]
  );

  const pending = await client.query(`
    SELECT dni."ownedDeliveredQuantity" - COALESCE(SUM(rri."returnedOkQuantity" + rri."damagedQuantity" + rri."lostQuantity"), 0) AS pending
    FROM "DeliveryNoteItem" dni
    LEFT JOIN "ReturnRecordItem" rri ON rri."catalogItemId" = dni."catalogItemId"
    LEFT JOIN "ReturnRecord" rr ON rr."id" = rri."returnRecordId" AND rr."operationId" = $1
    WHERE dni."id" = $2
    GROUP BY dni."ownedDeliveredQuantity"
  `, [ids.operation, ids.noteItem]);
  if (Number(pending.rows[0].pending) !== 3) throw new Error("Partial return pending quantity should be 3.");
  console.log("OK: partial return keeps 3 units pending from 10 delivered.");

  await client.query(`UPDATE "ReturnableInventoryBalance" SET "quantity" = 3 WHERE "companyId" = $1 AND "catalogItemId" = $2 AND "state" = 'DELIVERED'`, [ids.company, ids.item]);
  await client.query(`UPDATE "ReturnableInventoryBalance" SET "quantity" = 4 WHERE "companyId" = $1 AND "catalogItemId" = $2 AND "state" = 'WAREHOUSE'`, [ids.company, ids.item]);
  await client.query(`UPDATE "ReturnableInventoryBalance" SET "quantity" = 2 WHERE "companyId" = $1 AND "catalogItemId" = $2 AND "state" = 'DAMAGED'`, [ids.company, ids.item]);
  await client.query(`UPDATE "ReturnableInventoryBalance" SET "quantity" = 1 WHERE "companyId" = $1 AND "catalogItemId" = $2 AND "state" = 'LOST'`, [ids.company, ids.item]);

  const lifecycle = await client.query(`
    SELECT "state", "quantity"
    FROM "ReturnableInventoryBalance"
    WHERE "companyId" = $1 AND "catalogItemId" = $2
  `, [ids.company, ids.item]);
  const states = Object.fromEntries(lifecycle.rows.map((row) => [row.state, Number(row.quantity)]));
  if (states.DELIVERED !== 3 || states.WAREHOUSE !== 4 || states.DAMAGED !== 2 || states.LOST !== 1) {
    throw new Error(`Unexpected return lifecycle balances: ${JSON.stringify(states)}`);
  }
  console.log("OK: 4 returned OK, 2 damaged, 1 lost and 3 still delivered are represented correctly.");

  let rejected = false;
  try {
    await client.query(
      `INSERT INTO "ReturnRecordItem" ("id", "returnRecordId", "catalogItemId", "source", "nameSnapshot", "returnedOkQuantity", "damagedQuantity", "lostQuantity", "createdAt")
       VALUES ($1, $2, $3, 'EXTERNAL', 'Invalid', -1, 0, 0, NOW())`,
      [`invalid_${suffix}`, ids.record, ids.item]
    );
  } catch {
    rejected = true;
  }
  if (!rejected) throw new Error("Negative return quantities were not rejected by PostgreSQL.");
  console.log("OK: PostgreSQL rejects negative return quantities.");

  await client.query("ROLLBACK");
  console.log("OK: returns/damages smoke data rolled back.");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  console.error("ERROR:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
