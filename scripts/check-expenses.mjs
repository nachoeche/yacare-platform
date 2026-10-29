import pg from "pg";

const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = new Client({ connectionString: url });
await client.connect();

try {
  const tables = await client.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema='public' AND table_name IN ('ExpenseCategory','ExpenseSubcategory','Expense','RecurringExpense','ExpensePayment')
  `);
  const names = new Set(tables.rows.map((row) => row.table_name));
  for (const name of ["ExpenseCategory", "ExpenseSubcategory", "Expense", "RecurringExpense", "ExpensePayment"]) {
    if (!names.has(name)) throw new Error(`Missing table ${name}`);
  }

  const permissions = await client.query(`SELECT key FROM "Permission" WHERE key = ANY($1::text[])`, [[
    "expenses.read", "expenses.create", "expenses.update", "expenses.pay"
  ]]);
  if (permissions.rowCount !== 4) throw new Error("Expense RBAC permissions are incomplete");

  await client.query("BEGIN");
  const suffix = Date.now().toString();
  const companyId = `check-exp-company-${suffix}`;
  await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,'Expense Check',$2,NOW(),NOW())`, [companyId, `expense-check-${suffix}`]);
  const categoryId = `check-exp-cat-${suffix}`;
  await client.query(`INSERT INTO "ExpenseCategory" (id,"companyId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,'Servicios',true,NOW(),NOW())`, [categoryId, companyId]);
  const subcategoryId = `check-exp-sub-${suffix}`;
  await client.query(`INSERT INTO "ExpenseSubcategory" (id,"companyId","categoryId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,$3,'Internet',true,NOW(),NOW())`, [subcategoryId, companyId, categoryId]);
  const expenseId = `check-exp-${suffix}`;
  await client.query(`INSERT INTO "Expense" (id,"companyId","categoryId","subcategoryId",description,"totalAmount",currency,status,"issueDate","dueDate","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'Internet oficina',1000,'ARS','PENDING',NOW(),NOW() + interval '10 days',NOW(),NOW())`, [expenseId, companyId, categoryId, subcategoryId]);
  await client.query(`INSERT INTO "ExpensePayment" (id,"companyId","expenseId","paymentDate",amount,method,"createdAt") VALUES ($1,$2,$3,NOW(),400,'TRANSFER',NOW())`, [`check-exp-pay-${suffix}`, companyId, expenseId]);
  await client.query(`UPDATE "Expense" SET status='PARTIALLY_PAID' WHERE id=$1`, [expenseId]);
  const row = await client.query(`SELECT e."totalAmount", e.status, COALESCE(SUM(p.amount),0) AS paid FROM "Expense" e LEFT JOIN "ExpensePayment" p ON p."expenseId"=e.id WHERE e.id=$1 GROUP BY e.id`, [expenseId]);
  if (Number(row.rows[0].totalAmount) !== 1000 || Number(row.rows[0].paid) !== 400 || row.rows[0].status !== "PARTIALLY_PAID") throw new Error("Partial payment validation failed");

  const recurringId = `check-rec-${suffix}`;
  await client.query(`INSERT INTO "RecurringExpense" (id,"companyId","categoryId",name,amount,currency,frequency,interval,"startDate","nextOccurrenceAt","dueDays","isActive","createdAt","updatedAt") VALUES ($1,$2,$3,'Internet mensual',1000,'ARS','MONTHLY',1,NOW(),NOW(),10,true,NOW(),NOW())`, [recurringId, companyId, categoryId]);
  const rec = await client.query(`SELECT frequency, amount, "dueDays" FROM "RecurringExpense" WHERE id=$1`, [recurringId]);
  if (rec.rows[0].frequency !== "MONTHLY" || Number(rec.rows[0].amount) !== 1000 || Number(rec.rows[0].dueDays) !== 10) throw new Error("Recurring expense validation failed");

  await client.query("ROLLBACK");
  console.log("Expenses check OK");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
