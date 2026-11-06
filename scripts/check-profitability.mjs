import pg from "pg";

const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = new Client({ connectionString: url });
await client.connect();

try {
  const enumRows = await client.query(`
    SELECT e.enumlabel
    FROM pg_type t
    JOIN pg_enum e ON t.oid = e.enumtypid
    WHERE t.typname = 'ExpenseProfitabilityType'
    ORDER BY e.enumsortorder
  `);
  const expected = ["DIRECT", "LOGISTICS", "EXCLUDED"];
  if (enumRows.rows.map((row) => row.enumlabel).join(",") !== expected.join(",")) {
    throw new Error("ExpenseProfitabilityType enum is incomplete");
  }

  const columns = await client.query(`
    SELECT table_name, column_name
    FROM information_schema.columns
    WHERE table_schema='public'
      AND ((table_name='Expense' AND column_name='profitabilityType')
        OR (table_name='RecurringExpense' AND column_name='profitabilityType'))
  `);
  if (columns.rowCount !== 2) throw new Error("Profitability classification columns are incomplete");

  const permission = await client.query(`SELECT key FROM "Permission" WHERE key='profitability.read'`);
  if (permission.rowCount !== 1) throw new Error("Missing profitability.read permission");

  await client.query("BEGIN");
  const suffix = Date.now().toString();
  const companyId = `check-profit-company-${suffix}`;
  const clientId = `check-profit-client-${suffix}`;
  const operationId = `check-profit-operation-${suffix}`;
  const resourceId = `check-profit-resource-${suffix}`;
  const employeeId = `check-profit-employee-${suffix}`;
  const categoryId = `check-profit-category-${suffix}`;
  const productId = `check-profit-product-${suffix}`;

  await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,'Profitability Check',$2,NOW(),NOW())`, [companyId, `profitability-check-${suffix}`]);
  await client.query(`INSERT INTO "Client" (id,"companyId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,'Cliente Rentabilidad',true,NOW(),NOW())`, [clientId, companyId]);
  await client.query(`INSERT INTO "Operation" (id,"companyId","clientId",name,type,status,"createdAt","updatedAt") VALUES ($1,$2,$3,'Operación Rentabilidad','EVENT','COMPLETED',NOW(),NOW())`, [operationId, companyId, clientId]);
  await client.query(`INSERT INTO "Resource" (id,"companyId",name,cost,"totalQuantity","isActive","createdAt","updatedAt") VALUES ($1,$2,'Empleado recurso',100,1,true,NOW(),NOW())`, [resourceId, companyId]);
  await client.query(`INSERT INTO "Employee" (id,"companyId","resourceId",name,status,"employmentType","createdAt","updatedAt") VALUES ($1,$2,$3,'Empleado Check','ACTIVE','EMPLOYEE',NOW(),NOW())`, [employeeId, companyId, resourceId]);
  await client.query(`INSERT INTO "CatalogItem" (id,"companyId",type,"operationalType",name,cost,price,"trackStock","isActive","createdAt","updatedAt") VALUES ($1,$2,'PRODUCT','NON_STOCK','Producto Check',200,500,false,true,NOW(),NOW())`, [productId, companyId]);
  await client.query(`INSERT INTO "OperationItem" (id,"operationId","sourceCatalogItemId",type,"operationalTypeSnapshot",name,quantity,"unitCost",position,"createdAt","updatedAt") VALUES ($1,$2,$3,'PRODUCT','NON_STOCK','Producto Check',2,200,0,NOW(),NOW())`, [`check-profit-product-item-${suffix}`, operationId, productId]);
  await client.query(`INSERT INTO "OperationItem" (id,"operationId","sourceResourceId",type,name,quantity,"unitCost",position,"createdAt","updatedAt") VALUES ($1,$2,$3,'RESOURCE','Empleado Check',3,100,1,NOW(),NOW())`, [`check-profit-resource-item-${suffix}`, operationId, resourceId]);
  await client.query(`INSERT INTO "ExpenseCategory" (id,"companyId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,'Rentabilidad',true,NOW(),NOW())`, [categoryId, companyId]);
  await client.query(`INSERT INTO "Expense" (id,"companyId","categoryId","operationId",description,"issueDate","totalAmount",currency,"profitabilityType",status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,'Logística',NOW(),50,'ARS','LOGISTICS','PENDING',NOW(),NOW())`, [`check-profit-exp-log-${suffix}`, companyId, categoryId, operationId]);
  await client.query(`INSERT INTO "Expense" (id,"companyId","categoryId","operationId",description,"issueDate","totalAmount",currency,"profitabilityType",status,"createdAt","updatedAt") VALUES ($1,$2,$3,$4,'Gasto directo',NOW(),25,'ARS','DIRECT','PENDING',NOW(),NOW())`, [`check-profit-exp-direct-${suffix}`, companyId, categoryId, operationId]);
  await client.query(`INSERT INTO "Invoice" (id,"companyId","clientId","operationId",number,status,currency,"exchangeRateSnapshot","baseCurrencySnapshot","totalAmount","issueDate","clientNameSnapshot","createdAt","updatedAt") VALUES ($1,$2,$3,$4,$5,'ISSUED','ARS',1,'ARS',1200,NOW(),'Cliente Rentabilidad',NOW(),NOW())`, [`check-profit-invoice-${suffix}`, companyId, clientId, operationId, `INV-CHECK-${suffix}`]);

  const amounts = await client.query(`
    SELECT
      (SELECT COALESCE(SUM(i."totalAmount"),0) FROM "Invoice" i WHERE i."operationId"=$1 AND i.status IN ('ISSUED','PARTIALLY_PAID','PAID')) AS revenue,
      (SELECT COALESCE(SUM(oi.quantity * oi."unitCost"),0) FROM "OperationItem" oi LEFT JOIN "Resource" r ON r.id=oi."sourceResourceId" LEFT JOIN "Employee" e ON e."resourceId"=r.id WHERE oi."operationId"=$1 AND e.id IS NULL) AS snapshot_cost,
      (SELECT COALESCE(SUM(oi.quantity * oi."unitCost"),0) FROM "OperationItem" oi JOIN "Resource" r ON r.id=oi."sourceResourceId" JOIN "Employee" e ON e."resourceId"=r.id WHERE oi."operationId"=$1) AS personnel_cost,
      (SELECT COALESCE(SUM(ex."totalAmount"),0) FROM "Expense" ex WHERE ex."operationId"=$1 AND ex.status <> 'CANCELLED' AND ex."profitabilityType"='LOGISTICS') AS logistics_cost,
      (SELECT COALESCE(SUM(ex."totalAmount"),0) FROM "Expense" ex WHERE ex."operationId"=$1 AND ex.status <> 'CANCELLED' AND ex."profitabilityType"='DIRECT') AS direct_expenses
  `, [operationId]);

  const row = amounts.rows[0];
  const revenue = Number(row.revenue);
  const snapshotCost = Number(row.snapshot_cost);
  const personnelCost = Number(row.personnel_cost);
  const logisticsCost = Number(row.logistics_cost);
  const directExpenses = Number(row.direct_expenses);
  const result = revenue - snapshotCost - personnelCost - logisticsCost - directExpenses;
  if (revenue !== 1200 || snapshotCost !== 400 || personnelCost !== 300 || logisticsCost !== 50 || directExpenses !== 25 || result !== 425) {
    throw new Error(`Unexpected profitability calculation: revenue=${revenue} snapshot=${snapshotCost} personnel=${personnelCost} logistics=${logisticsCost} direct=${directExpenses} result=${result}`);
  }

  await client.query("ROLLBACK");
  console.log("Profitability check OK");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
