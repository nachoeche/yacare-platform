import pg from "pg";
import crypto from "node:crypto";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

const suffix = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
const companyId = `delivery_company_${suffix}`;
const productId = `delivery_product_${suffix}`;
const operationId = `delivery_operation_${suffix}`;
const noteId = `delivery_note_${suffix}`;
const noteItemId = `delivery_item_${suffix}`;
const deliveryId = `delivery_${suffix}`;
const reservationId = `delivery_reservation_${suffix}`;
const balanceWarehouseId = `delivery_balance_w_${suffix}`;
const balanceDeliveredId = `delivery_balance_d_${suffix}`;

const client = new Client({ connectionString });
await client.connect();

async function assertSchema() {
  const tables = await client.query(`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('DeliveryNote', 'DeliveryNoteItem', 'Delivery')
  `);
  if (tables.rowCount !== 3) throw new Error("Delivery note tables are missing.");

  const statuses = await client.query(`
    SELECT enumlabel
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'DeliveryNoteStatus'
    ORDER BY enumsortorder
  `);
  const actual = statuses.rows.map((row) => row.enumlabel).join(",");
  if (actual !== "DRAFT,ISSUED,DELIVERED,VOIDED") {
    throw new Error(`Unexpected DeliveryNoteStatus values: ${actual}`);
  }
}

try {
  console.log("OK: PostgreSQL connection established.");
  await assertSchema();
  console.log("OK: DeliveryNote, DeliveryNoteItem and Delivery schema exists.");

  await client.query("BEGIN");
  await client.query(`INSERT INTO "Company" ("id", "name", "slug", "createdAt", "updatedAt") VALUES ($1, $2, $3, NOW(), NOW())`, [companyId, "Delivery smoke", `delivery-${suffix}`]);
  await client.query(`INSERT INTO "CatalogItem" ("id", "companyId", "type", "operationalType", "name", "trackStock", "createdAt", "updatedAt") VALUES ($1, $2, 'PRODUCT', 'RETURNABLE', $3, TRUE, NOW(), NOW())`, [productId, companyId, "Smoke chairs"]);
  await client.query(`INSERT INTO "Operation" ("id", "companyId", "name", "type", "origin", "status", "logisticsStatus", "confirmedAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'RENTAL', 'MANUAL', 'PLANNED', 'PREPARED', NOW(), NOW(), NOW())`, [operationId, companyId, "Delivery operation"]);
  await client.query(`INSERT INTO "ProductReservation" ("id", "companyId", "operationId", "catalogItemId", "quantity", "status", "reservedAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, $4, 6, 'RESERVED', NOW(), NOW(), NOW())`, [reservationId, companyId, operationId, productId]);
  await client.query(`INSERT INTO "ReturnableInventoryBalance" ("id", "companyId", "catalogItemId", "state", "quantity", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'WAREHOUSE', 10, NOW(), NOW()), ($4, $2, $3, 'DELIVERED', 0, NOW(), NOW())`, [balanceWarehouseId, companyId, productId, balanceDeliveredId]);
  await client.query(`INSERT INTO "DeliveryNote" ("id", "companyId", "operationId", "sequenceNumber", "number", "status", "issuedAt", "createdAt", "updatedAt") VALUES ($1, $2, $3, 1, 'R-00000001', 'ISSUED', NOW(), NOW(), NOW())`, [noteId, companyId, operationId]);
  await client.query(`INSERT INTO "DeliveryNoteItem" ("id", "deliveryNoteId", "catalogItemId", "nameSnapshot", "operationalTypeSnapshot", "quantity", "deliveredQuantity", "ownedDeliveredQuantity", "externalDeliveredQuantity", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'Smoke chairs', 'RETURNABLE', 6, 6, 6, 0, NOW(), NOW())`, [noteItemId, noteId, productId]);

  await client.query(`UPDATE "ReturnableInventoryBalance" SET "quantity" = 4 WHERE "id" = $1`, [balanceWarehouseId]);
  await client.query(`UPDATE "ReturnableInventoryBalance" SET "quantity" = 6 WHERE "id" = $1`, [balanceDeliveredId]);
  await client.query(`INSERT INTO "ReturnableInventoryMovement" ("id", "companyId", "catalogItemId", "operationId", "type", "quantity", "fromState", "toState", "note", "createdAt") VALUES ($1, $2, $3, $4, 'DELIVERY', 6, 'WAREHOUSE', 'DELIVERED', 'Smoke delivery', NOW())`, [`delivery_movement_${suffix}`, companyId, productId, operationId]);
  await client.query(`INSERT INTO "Delivery" ("id", "companyId", "operationId", "deliveryNoteId", "deliveredAt", "responsibleName", "createdAt") VALUES ($1, $2, $3, $4, NOW(), 'Smoke responsible', NOW())`, [deliveryId, companyId, operationId, noteId]);
  await client.query(`UPDATE "DeliveryNote" SET "status" = 'DELIVERED', "updatedAt" = NOW() WHERE "id" = $1`, [noteId]);

  const balances = await client.query(`SELECT "state", "quantity" FROM "ReturnableInventoryBalance" WHERE "companyId" = $1 AND "catalogItemId" = $2`, [companyId, productId]);
  const values = Object.fromEntries(balances.rows.map((row) => [row.state, Number(row.quantity)]));
  if (values.WAREHOUSE !== 4 || values.DELIVERED !== 6) throw new Error("Physical delivery balance validation failed.");
  console.log("OK: confirmed delivery can move returnable inventory from warehouse to delivered state.");

  let invalidQuantityRejected = false;
  try {
    await client.query(`INSERT INTO "DeliveryNoteItem" ("id", "deliveryNoteId", "nameSnapshot", "quantity", "deliveredQuantity", "createdAt", "updatedAt") VALUES ($1, $2, 'Invalid', 2, 3, NOW(), NOW())`, [`invalid_${suffix}`, noteId]);
  } catch {
    invalidQuantityRejected = true;
  }
  if (!invalidQuantityRejected) throw new Error("Delivery quantity integrity constraint is missing.");
  console.log("OK: delivered quantity cannot exceed delivery note quantity.");

  await client.query("ROLLBACK");
  console.log("OK: delivery note smoke data rolled back.");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await client.end();
}
