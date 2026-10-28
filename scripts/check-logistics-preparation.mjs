import pg from "pg";
import crypto from "node:crypto";
const { Client } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");
const client = new Client({ connectionString });
await client.connect();
const suffix = `${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;
const companyId=`log_company_${suffix}`, productId=`log_product_${suffix}`, operationId=`log_operation_${suffix}`;
try {
  console.log("OK: PostgreSQL connection established.");
  const statusColumn = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='Operation' AND column_name='logisticsStatus'`);
  const prepTable = await client.query(`SELECT to_regclass('public."LogisticsPreparationItem"') AS table_name`);
  if (statusColumn.rowCount !== 1 || !prepTable.rows[0].table_name) throw new Error("Logistics preparation schema is missing.");
  console.log("OK: logistics status and preparation table exist.");

  await client.query(`INSERT INTO "Company" ("id","name","slug","createdAt","updatedAt") VALUES ($1,$2,$3,NOW(),NOW())`, [companyId,"Logistics smoke",`log-${suffix}`]);
  await client.query(`INSERT INTO "CatalogItem" ("id","companyId","type","operationalType","name","trackStock","createdAt","updatedAt") VALUES ($1,$2,'PRODUCT','RETURNABLE',$3,TRUE,NOW(),NOW())`, [productId,companyId,"Smoke product"]);
  await client.query(`INSERT INTO "Operation" ("id","companyId","name","type","origin","status","logisticsStatus","confirmedAt","createdAt","updatedAt") VALUES ($1,$2,$3,'RENTAL','MANUAL','PLANNED','PENDING',NOW(),NOW(),NOW())`, [operationId,companyId,"Logistics operation"]);
  await client.query(`INSERT INTO "OperationItem" ("id","operationId","sourceCatalogItemId","type","operationalTypeSnapshot","name","quantity","unitCost","position","createdAt","updatedAt") VALUES ($1,$2,$3,'PRODUCT','RETURNABLE',$4,10,0,0,NOW(),NOW())`, [`log_item_${suffix}`,operationId,productId,"Smoke product"]);
  await client.query(`INSERT INTO "LogisticsPreparationItem" ("id","companyId","operationId","catalogItemId","preparedQuantity","createdAt","updatedAt") VALUES ($1,$2,$3,$4,4,NOW(),NOW())`, [`log_prep_${suffix}`,companyId,operationId,productId]);
  const partial = await client.query(`SELECT 10::numeric AS needed, "preparedQuantity" AS prepared, 10::numeric - "preparedQuantity" AS pending FROM "LogisticsPreparationItem" WHERE "operationId"=$1 AND "catalogItemId"=$2`,[operationId,productId]);
  if (Number(partial.rows[0].prepared)!==4 || Number(partial.rows[0].pending)!==6) throw new Error("Partial preparation calculation failed.");
  console.log("OK: partial preparation supports needed 10 / prepared 4 / pending 6.");
  await client.query(`UPDATE "LogisticsPreparationItem" SET "preparedQuantity"=10,"updatedAt"=NOW() WHERE "operationId"=$1 AND "catalogItemId"=$2`,[operationId,productId]);
  await client.query(`UPDATE "Operation" SET "logisticsStatus"='PREPARED',"updatedAt"=NOW() WHERE "id"=$1`,[operationId]);
  const completed = await client.query(`SELECT "logisticsStatus" FROM "Operation" WHERE "id"=$1`,[operationId]);
  if (completed.rows[0].logisticsStatus!=="PREPARED") throw new Error("Prepared status transition failed.");
  console.log("OK: logistics lifecycle can reach PREPARED independently from OperationStatus.");
} finally {
  await client.query(`DELETE FROM "Company" WHERE "id"=$1`,[companyId]).catch(()=>{});
  await client.end();
}
console.log("OK: logistics smoke data cleaned up.");
