import pg from "pg";

const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = new Client({ connectionString: url });
await client.connect();

try {
  const tables = await client.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema='public' AND table_name IN ('Invoice','InvoiceItem')
  `);
  const names = new Set(tables.rows.map((row) => row.table_name));
  for (const name of ["Invoice", "InvoiceItem"]) {
    if (!names.has(name)) throw new Error(`Missing table ${name}`);
  }

  const paymentColumn = await client.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema='public' AND table_name='Payment' AND column_name='invoiceId'
  `);
  if (paymentColumn.rowCount !== 1) throw new Error("Payment.invoiceId is missing");

  const statuses = await client.query(`
    SELECT e.enumlabel
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'InvoiceStatus'
    ORDER BY e.enumsortorder
  `);
  const expectedStatuses = ["DRAFT","ISSUED","PARTIALLY_PAID","PAID","CANCELLED"];
  if (statuses.rows.map((row)=>row.enumlabel).join(",") !== expectedStatuses.join(",")) {
    throw new Error("InvoiceStatus enum is incomplete");
  }

  const permissions = await client.query(`SELECT key FROM "Permission" WHERE key = ANY($1::text[])`, [[
    "invoices.read", "invoices.create", "invoices.update", "invoices.issue", "invoices.cancel"
  ]]);
  if (permissions.rowCount !== 5) throw new Error("Invoicing RBAC permissions are incomplete");

  await client.query("BEGIN");
  const suffix = Date.now().toString();
  const companyId = `check-invoice-company-${suffix}`;
  const clientId = `check-invoice-client-${suffix}`;
  const quoteId = `check-invoice-quote-${suffix}`;
  const operationId = `check-invoice-operation-${suffix}`;
  const invoiceId = `check-invoice-${suffix}`;
  const itemId = `check-invoice-item-${suffix}`;
  const payment1 = `check-invoice-payment-1-${suffix}`;
  const payment2 = `check-invoice-payment-2-${suffix}`;

  await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,'Invoice Check',$2,NOW(),NOW())`, [companyId, `invoice-check-${suffix}`]);
  await client.query(`INSERT INTO "Client" (id,"companyId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,'Cliente factura',true,NOW(),NOW())`, [clientId, companyId]);
  await client.query(`INSERT INTO "Quote" (id,"companyId","clientId",title,status,currency,"createdAt","updatedAt") VALUES ($1,$2,$3,'Presupuesto factura','ACCEPTED','ARS',NOW(),NOW())`, [quoteId, companyId, clientId]);
  await client.query(`INSERT INTO "Operation" (id,"companyId","quoteId","clientId",name,type,origin,status,"logisticsStatus","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'Operación factura','EVENT','QUOTE','PLANNED','PENDING',NOW(),NOW())`, [operationId, companyId, quoteId, clientId]);

  await client.query(`INSERT INTO "Invoice" (id,"companyId","clientId","quoteId","operationId",number,status,currency,"totalAmount","clientNameSnapshot","quoteTitleSnapshot","operationNameSnapshot","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,'INV-00000001','DRAFT','ARS',1000,'Cliente factura','Presupuesto factura','Operación factura',NOW(),NOW())`, [invoiceId, companyId, clientId, quoteId, operationId]);
  await client.query(`INSERT INTO "InvoiceItem" (id,"invoiceId",description,quantity,"unitPrice","lineTotal",position,"createdAt","updatedAt") VALUES ($1,$2,'Servicio administrativo',2,500,1000,0,NOW(),NOW())`, [itemId, invoiceId]);

  await client.query(`UPDATE "Invoice" SET status='ISSUED', "issueDate"=NOW(), "updatedAt"=NOW() WHERE id=$1`, [invoiceId]);
  await client.query(`INSERT INTO "Payment" (id,"companyId","clientId","quoteId","operationId","invoiceId",type,status,amount,currency,"receivedAt","clientNameSnapshot","quoteTitleSnapshot","operationNameSnapshot","createdAt") VALUES ($1,$2,$3,$4,$5,$6,'PARTIAL','REGISTERED',400,'ARS',NOW(),'Cliente factura','Presupuesto factura','Operación factura',NOW())`, [payment1, companyId, clientId, quoteId, operationId, invoiceId]);
  await client.query(`UPDATE "Invoice" SET status='PARTIALLY_PAID', "updatedAt"=NOW() WHERE id=$1`, [invoiceId]);

  let row = await client.query(`SELECT i.status,i."totalAmount",COALESCE(SUM(p.amount) FILTER (WHERE p.status='REGISTERED'),0) AS paid FROM "Invoice" i LEFT JOIN "Payment" p ON p."invoiceId"=i.id WHERE i.id=$1 GROUP BY i.id`, [invoiceId]);
  if (row.rows[0].status !== "PARTIALLY_PAID" || Number(row.rows[0].paid) !== 400 || Number(row.rows[0].totalAmount) !== 1000) throw new Error("Partial invoice payment validation failed");

  await client.query(`INSERT INTO "Payment" (id,"companyId","clientId","quoteId","operationId","invoiceId",type,status,amount,currency,"receivedAt","clientNameSnapshot","quoteTitleSnapshot","operationNameSnapshot","createdAt") VALUES ($1,$2,$3,$4,$5,$6,'FULL','REGISTERED',600,'ARS',NOW(),'Cliente factura','Presupuesto factura','Operación factura',NOW())`, [payment2, companyId, clientId, quoteId, operationId, invoiceId]);
  await client.query(`UPDATE "Invoice" SET status='PAID', "updatedAt"=NOW() WHERE id=$1`, [invoiceId]);

  row = await client.query(`SELECT i.status,i."totalAmount",COALESCE(SUM(p.amount) FILTER (WHERE p.status='REGISTERED'),0) AS paid FROM "Invoice" i LEFT JOIN "Payment" p ON p."invoiceId"=i.id WHERE i.id=$1 GROUP BY i.id`, [invoiceId]);
  if (row.rows[0].status !== "PAID" || Number(row.rows[0].paid) !== 1000) throw new Error("Paid invoice validation failed");

  await client.query("ROLLBACK");
  console.log("Administrative invoicing check OK");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
