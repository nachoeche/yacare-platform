import pg from "pg";

const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = new Client({ connectionString: url });
await client.connect();

try {
  const tables = await client.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema='public' AND table_name IN ('Payment','Guarantee')
  `);
  const names = new Set(tables.rows.map((row) => row.table_name));
  for (const name of ["Payment", "Guarantee"]) {
    if (!names.has(name)) throw new Error(`Missing table ${name}`);
  }

  const permissions = await client.query(`SELECT key FROM "Permission" WHERE key = ANY($1::text[])`, [[
    "payments.read", "payments.create", "payments.void", "guarantees.manage"
  ]]);
  if (permissions.rowCount !== 4) throw new Error("Payments/guarantees RBAC permissions are incomplete");

  await client.query("BEGIN");
  const suffix = Date.now().toString();
  const companyId = `check-pay-company-${suffix}`;
  const clientId = `check-pay-client-${suffix}`;
  const quoteId = `check-pay-quote-${suffix}`;
  const operationId = `check-pay-op-${suffix}`;
  const paymentId = `check-payment-${suffix}`;
  const guaranteeId = `check-guarantee-${suffix}`;

  await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,'Payments Check',$2,NOW(),NOW())`, [companyId, `payments-check-${suffix}`]);
  await client.query(`INSERT INTO "Client" (id,"companyId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,'Cliente prueba',true,NOW(),NOW())`, [clientId, companyId]);
  await client.query(`INSERT INTO "Quote" (id,"companyId","clientId",title,status,currency,"createdAt","updatedAt") VALUES ($1,$2,$3,'Presupuesto prueba','ACCEPTED','ARS',NOW(),NOW())`, [quoteId, companyId, clientId]);
  await client.query(`INSERT INTO "Operation" (id,"companyId","quoteId","clientId",name,type,origin,status,"logisticsStatus","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'Operación prueba','EVENT','QUOTE','PLANNED','PENDING',NOW(),NOW())`, [operationId, companyId, quoteId, clientId]);

  await client.query(`INSERT INTO "Payment" (id,"companyId","clientId","quoteId","operationId",type,status,amount,currency,"receivedAt","clientNameSnapshot","quoteTitleSnapshot","operationNameSnapshot","createdAt") VALUES ($1,$2,$3,$4,$5,'DEPOSIT','REGISTERED',25000,'ARS',NOW(),'Cliente prueba','Presupuesto prueba','Operación prueba',NOW())`, [paymentId, companyId, clientId, quoteId, operationId]);
  const payment = await client.query(`SELECT type,status,amount,currency FROM "Payment" WHERE id=$1`, [paymentId]);
  if (payment.rows[0].type !== "DEPOSIT" || payment.rows[0].status !== "REGISTERED" || Number(payment.rows[0].amount) !== 25000) throw new Error("Commercial payment validation failed");

  await client.query(`INSERT INTO "Guarantee" (id,"companyId","clientId","quoteId","operationId",status,amount,"retainedAmount",currency,"receivedAt","clientNameSnapshot","quoteTitleSnapshot","operationNameSnapshot","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,'RECEIVED',100000,0,'ARS',NOW(),'Cliente prueba','Presupuesto prueba','Operación prueba',NOW(),NOW())`, [guaranteeId, companyId, clientId, quoteId, operationId]);
  await client.query(`UPDATE "Guarantee" SET status='PARTIALLY_RETAINED', "retainedAmount"=30000, "resolvedAt"=NOW(), "updatedAt"=NOW() WHERE id=$1`, [guaranteeId]);
  const guarantee = await client.query(`SELECT status,amount,"retainedAmount" FROM "Guarantee" WHERE id=$1`, [guaranteeId]);
  if (guarantee.rows[0].status !== "PARTIALLY_RETAINED" || Number(guarantee.rows[0].amount) !== 100000 || Number(guarantee.rows[0].retainedAmount) !== 30000) throw new Error("Guarantee lifecycle validation failed");

  const commercialTotal = await client.query(`SELECT COALESCE(SUM(amount),0) AS total FROM "Payment" WHERE "companyId"=$1 AND status='REGISTERED'`, [companyId]);
  if (Number(commercialTotal.rows[0].total) !== 25000) throw new Error("Commercial income total is incorrect");
  if (Number(commercialTotal.rows[0].total) === 125000) throw new Error("Guarantee was incorrectly mixed with commercial income");

  await client.query("ROLLBACK");
  console.log("Payments and guarantees check OK");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
