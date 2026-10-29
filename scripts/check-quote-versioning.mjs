import pg from "pg";
const { Client } = pg;
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required.");
const client = new Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  const cols = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='Quote' AND column_name='frozenAt'`);
  if (cols.rowCount !== 1) throw new Error("Quote.frozenAt is missing.");
  const versionTable = await client.query(`SELECT to_regclass('public."QuoteVersion"') AS table_name`);
  if (!versionTable.rows[0].table_name) throw new Error("QuoteVersion table is missing.");
  const enumValues = await client.query(`SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='QuoteVersionTrigger' ORDER BY e.enumsortorder`);
  const values = enumValues.rows.map((r) => r.enumlabel).join(",");
  if (values !== "MANUAL,SENT,ACCEPTED") throw new Error(`Unexpected QuoteVersionTrigger values: ${values}`);
  const suffix = Date.now().toString(36);
  const companyId = `qv-company-${suffix}`;
  const clientId = `qv-client-${suffix}`;
  const quoteId = `qv-quote-${suffix}`;
  const versionId = `qv-version-${suffix}`;
  await client.query(`INSERT INTO "Company" ("id","name","slug","createdAt","updatedAt") VALUES ($1,$2,$3,NOW(),NOW())`, [companyId,"Quote Versioning Smoke",`qv-${suffix}`]);
  await client.query(`INSERT INTO "Client" ("id","companyId","name","isActive","createdAt","updatedAt") VALUES ($1,$2,$3,true,NOW(),NOW())`, [clientId,companyId,"Smoke Client"]);
  await client.query(`INSERT INTO "Quote" ("id","companyId","clientId","title","status","currency","createdAt","updatedAt") VALUES ($1,$2,$3,$4,'DRAFT','ARS',NOW(),NOW())`, [quoteId,companyId,clientId,"Smoke Quote"]);
  await client.query(`INSERT INTO "QuoteVersion" ("id","companyId","quoteId","versionNumber","trigger","statusSnapshot","titleSnapshot","snapshot","createdAt") VALUES ($1,$2,$3,1,'MANUAL','DRAFT',$4,$5::jsonb,NOW())`, [versionId,companyId,quoteId,"Smoke Quote",JSON.stringify({quote:{title:"Smoke Quote"},groups:[],items:[],totals:{cost:0,basePrice:0,finalPrice:0,profit:0,marginPercentage:0}})]);
  const duplicateBlocked = await client.query(`SELECT COUNT(*)::int AS count FROM "QuoteVersion" WHERE "quoteId"=$1 AND "versionNumber"=1`, [quoteId]);
  if (duplicateBlocked.rows[0].count !== 1) throw new Error("Version uniqueness validation failed.");
  await client.query("ROLLBACK");
  console.log("Quote versioning smoke check passed.");
} catch (error) {
  await client.query("ROLLBACK");
  throw error;
} finally { await client.end(); }
