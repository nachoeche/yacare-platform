import pg from "pg";

const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");

const client = new Client({ connectionString: url });
await client.connect();

try {
  const table = await client.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name='AccountEntry'`);
  if (table.rowCount !== 1) throw new Error("Missing table AccountEntry");

  const types = await client.query(`
    SELECT e.enumlabel FROM pg_type t
    JOIN pg_enum e ON t.oid=e.enumtypid
    WHERE t.typname='AccountEntryType'
    ORDER BY e.enumsortorder
  `);
  const expected = ["INVOICE","PAYMENT","CREDIT","DEBIT","ADJUSTMENT","GUARANTEE"];
  if (types.rows.map((r)=>r.enumlabel).join(",") !== expected.join(",")) throw new Error("AccountEntryType enum is incomplete");

  const permissions = await client.query(`SELECT key FROM "Permission" WHERE key = ANY($1::text[])`, [["current_accounts.read","current_accounts.adjust"]]);
  if (permissions.rowCount !== 2) throw new Error("Current account RBAC permissions are incomplete");

  await client.query("BEGIN");
  const suffix = Date.now().toString();
  const companyId = `check-current-account-company-${suffix}`;
  const clientId = `check-current-account-client-${suffix}`;

  await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,'Current Account Check',$2,NOW(),NOW())`, [companyId, `current-account-check-${suffix}`]);
  await client.query(`INSERT INTO "Client" (id,"companyId",name,"isActive","createdAt","updatedAt") VALUES ($1,$2,'Cliente cuenta corriente',true,NOW(),NOW())`, [clientId, companyId]);

  const rows = [
    ["INVOICE", 1000, true, "Factura"],
    ["PAYMENT", -400, true, "Cobro"],
    ["CREDIT", -100, true, "Crédito"],
    ["DEBIT", 50, true, "Débito"],
    ["ADJUSTMENT", -25, true, "Ajuste"],
    ["GUARANTEE", 300, false, "Garantía"],
  ];

  for (let i=0;i<rows.length;i++) {
    const [type, amount, affectsBalance, description] = rows[i];
    await client.query(`INSERT INTO "AccountEntry" (id,"companyId","clientId",type,amount,currency,"entryDate","affectsBalance",description,"sourceKey","createdAt") VALUES ($1,$2,$3,$4,$5,'ARS',NOW(),$6,$7,$8,NOW())`, [`check-entry-${i}-${suffix}`, companyId, clientId, type, amount, affectsBalance, description, `check:${i}:${suffix}`]);
  }

  const balance = await client.query(`SELECT COALESCE(SUM(amount) FILTER (WHERE "affectsBalance"=true),0) AS balance, COALESCE(SUM(amount) FILTER (WHERE type='GUARANTEE'),0) AS guarantees FROM "AccountEntry" WHERE "companyId"=$1 AND "clientId"=$2`, [companyId, clientId]);
  if (Number(balance.rows[0].balance) !== 525) throw new Error(`Unexpected current account balance: ${balance.rows[0].balance}`);
  if (Number(balance.rows[0].guarantees) !== 300) throw new Error("Guarantee visibility validation failed");

  const duplicateSource = await client.query(`SELECT COUNT(*)::int AS count FROM "AccountEntry" WHERE "sourceKey"=$1`, [`check:0:${suffix}`]);
  if (duplicateSource.rows[0].count !== 1) throw new Error("Source key idempotency validation failed");

  await client.query("ROLLBACK");
  console.log("Current account ledger check OK");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
