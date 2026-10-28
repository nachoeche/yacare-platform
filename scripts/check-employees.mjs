import pg from "pg";
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
const ok = (message) => console.log(`OK: ${message}`);
const assert = (condition, message) => { if (!condition) throw new Error(message); };

await client.connect();
ok("PostgreSQL connection established.");
try {
  const tables = await client.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name IN ('Employee','EmployeeDocument')`);
  assert(tables.rowCount === 2, "Employee tables are missing.");
  ok("Employee and EmployeeDocument tables exist.");

  const operationColumn = await client.query(`SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='Operation' AND column_name='responsibleEmployeeId'`);
  assert(operationColumn.rowCount === 1, "Operation.responsibleEmployeeId is missing.");
  ok("Operations can reference a formal Employee without removing responsibleName snapshot.");

  const permissions = await client.query(`SELECT key FROM "Permission" WHERE key IN ('employees.read','employees.create','employees.update','employees.delete')`);
  assert(permissions.rowCount === 4, "Employee RBAC permissions are missing.");
  ok("Employee RBAC permissions exist.");

  await client.query("BEGIN");
  const stamp = Date.now();
  const companyId = `employee-check-${stamp}`;
  const resourceId = `${companyId}-resource`;
  const employeeId = `${companyId}-employee`;
  await client.query(`INSERT INTO "Company" (id,name,slug,"createdAt","updatedAt") VALUES ($1,'Employee Check',$2,NOW(),NOW())`, [companyId, `employee-check-${stamp}`]);
  await client.query(`INSERT INTO "Resource" (id,"companyId",name,"totalQuantity","releasePolicy","isActive","createdAt","updatedAt") VALUES ($1,$2,'Mozo QA',1,'AUTO',true,NOW(),NOW())`, [resourceId, companyId]);
  await client.query(`INSERT INTO "Employee" (id,"companyId","resourceId",name,"documentType","documentNumber",position,"employmentType",cost,status,"createdAt","updatedAt") VALUES ($1,$2,$3,'Empleado QA','DNI','12345678','Mozo','EMPLOYEE',1500,'ACTIVE',NOW(),NOW())`, [employeeId, companyId, resourceId]);
  const row = await client.query(`SELECT e.name, e.status, r.name AS resource_name FROM "Employee" e LEFT JOIN "Resource" r ON r.id=e."resourceId" WHERE e.id=$1`, [employeeId]);
  assert(row.rowCount === 1 && row.rows[0].resource_name === 'Mozo QA', "Employee to Resource link failed.");
  ok("Employee can optionally link to Resource.");

  await client.query(`INSERT INTO "EmployeeDocument" (id,"employeeId",name,type,"fileUrl","createdAt","updatedAt") VALUES ($1,$2,'DNI frente','IDENTITY','https://example.invalid/private-ref',NOW(),NOW())`, [`${employeeId}-doc`, employeeId]);
  const docs = await client.query(`SELECT COUNT(*)::int AS count FROM "EmployeeDocument" WHERE "employeeId"=$1`, [employeeId]);
  assert(docs.rows[0].count === 1, "Employee document metadata failed.");
  ok("Employee documentation metadata can be persisted.");

  let duplicateBlocked = false;
  try {
    await client.query(`INSERT INTO "Employee" (id,"companyId","resourceId",name,"employmentType",status,"createdAt","updatedAt") VALUES ($1,$2,$3,'Otro QA','EMPLOYEE','ACTIVE',NOW(),NOW())`, [`${employeeId}-2`, companyId, resourceId]);
  } catch { duplicateBlocked = true; }
  assert(duplicateBlocked, "A Resource must not be linked to more than one Employee.");
  ok("Resource to Employee link is one-to-zero/one.");

  await client.query("ROLLBACK");
  ok("employee smoke data cleaned up.");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  throw error;
} finally {
  await client.end();
}
