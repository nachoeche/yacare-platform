import pg from "pg";

const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const permission = await client.query(`SELECT 1 FROM "Permission" WHERE "key" = 'accounts_payable.read' LIMIT 1`);
  if (!permission.rowCount) throw new Error("Missing accounts_payable.read permission");

  const table = await client.query(`SELECT to_regclass('public."AccountsPayable"') AS name`);
  if (table.rows[0]?.name) throw new Error("AccountsPayable table should not exist; AP must remain a projection");

  const expenseCols = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='Expense' AND column_name IN ('supplierId','dueDate','totalAmount','status')`);
  if (expenseCols.rowCount !== 4) throw new Error("Expense is missing fields required by Accounts Payable");

  const paymentCols = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='ExpensePayment' AND column_name IN ('expenseId','amount','paymentDate')`);
  if (paymentCols.rowCount !== 3) throw new Error("ExpensePayment is missing fields required by Accounts Payable");

  const projection = await client.query(`
    SELECT e."id", e."totalAmount", COALESCE(SUM(p."amount"),0) AS paid,
           e."totalAmount" - COALESCE(SUM(p."amount"),0) AS balance
    FROM "Expense" e
    LEFT JOIN "ExpensePayment" p ON p."expenseId" = e."id"
    WHERE e."supplierId" IS NOT NULL
    GROUP BY e."id"
    LIMIT 1
  `);
  console.log(`Accounts Payable projection check OK (${projection.rowCount} sample obligations).`);
} finally {
  await client.end();
}
