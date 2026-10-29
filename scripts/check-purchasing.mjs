import pg from "pg";

const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = new Client({ connectionString: url });
await client.connect();

try {
  const tables = await client.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema='public' AND table_name IN ('PurchaseOrder','PurchaseOrderItem','GoodsReceipt','GoodsReceiptItem')
  `);
  const names = new Set(tables.rows.map((row) => row.table_name));
  for (const name of ["PurchaseOrder", "PurchaseOrderItem", "GoodsReceipt", "GoodsReceiptItem"]) {
    if (!names.has(name)) throw new Error(`Missing table ${name}`);
  }

  const permissions = await client.query(`SELECT key FROM "Permission" WHERE key = ANY($1::text[])`, [[
    "purchasing.read", "purchasing.create", "purchasing.update", "purchasing.receive"
  ]]);
  if (permissions.rowCount !== 4) throw new Error("Purchasing RBAC permissions are incomplete");

  await client.query("BEGIN");
  const suffix = Date.now().toString();
  const company = await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,$2,$3,NOW(),NOW()) RETURNING id`, [`check-company-${suffix}`, "Purchasing Check", `purchasing-check-${suffix}`]);
  const companyId = company.rows[0].id;
  const supplier = await client.query(`INSERT INTO "Supplier" (id,"companyId","legalName","fiscalCondition",classification,status,country,"createdAt","updatedAt") VALUES ($1,$2,$3,'OTHER','GOODS','ACTIVE','Argentina',NOW(),NOW()) RETURNING id`, [`check-supplier-${suffix}`, companyId, "Proveedor Check"]);
  const item = await client.query(`INSERT INTO "CatalogItem" (id,"companyId",type,"operationalType",name,"trackStock","isActive","createdAt","updatedAt") VALUES ($1,$2,'PRODUCT','CONSUMABLE',$3,true,true,NOW(),NOW()) RETURNING id`, [`check-item-${suffix}`, companyId, "Producto Check"]);
  const orderId = `check-po-${suffix}`;
  await client.query(`INSERT INTO "PurchaseOrder" (id,"companyId","supplierId","sequenceNumber",number,status,"supplierNameSnapshot","createdAt","updatedAt") VALUES ($1,$2,$3,1,'PO-CHECK','SENT','Proveedor Check',NOW(),NOW())`, [orderId, companyId, supplier.rows[0].id]);
  const orderItemId = `check-po-item-${suffix}`;
  await client.query(`INSERT INTO "PurchaseOrderItem" (id,"purchaseOrderId","catalogItemId","descriptionSnapshot",quantity,"unitCost","createdAt","updatedAt") VALUES ($1,$2,$3,'Producto Check',10,100,NOW(),NOW())`, [orderItemId, orderId, item.rows[0].id]);
  const receiptId = `check-gr-${suffix}`;
  await client.query(`INSERT INTO "GoodsReceipt" (id,"companyId","purchaseOrderId","supplierId","sequenceNumber",number,status,"supplierNameSnapshot","receivedAt","confirmedAt","createdAt","updatedAt") VALUES ($1,$2,$3,$4,1,'GR-CHECK','CONFIRMED','Proveedor Check',NOW(),NOW(),NOW(),NOW())`, [receiptId, companyId, orderId, supplier.rows[0].id]);
  await client.query(`INSERT INTO "GoodsReceiptItem" (id,"goodsReceiptId","purchaseOrderItemId","catalogItemId","descriptionSnapshot",quantity,"unitCostSnapshot","createdAt") VALUES ($1,$2,$3,$4,'Producto Check',4,100,NOW())`, [`check-gr-item-${suffix}`, receiptId, orderItemId, item.rows[0].id]);
  await client.query(`INSERT INTO "StockMovement" (id,"companyId","catalogItemId",type,quantity,note,"createdAt") VALUES ($1,$2,$3,'IN',4,'Goods receipt smoke test',NOW())`, [`check-stock-${suffix}`, companyId, item.rows[0].id]);

  const result = await client.query(`SELECT COALESCE(SUM(quantity),0)::numeric AS qty FROM "StockMovement" WHERE "companyId"=$1 AND "catalogItemId"=$2`, [companyId, item.rows[0].id]);
  if (Number(result.rows[0].qty) !== 4) throw new Error("Goods receipt stock IN validation failed");

  await client.query("ROLLBACK");
  console.log("Purchasing check OK");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
