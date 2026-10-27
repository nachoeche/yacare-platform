import pg from "pg";

const { Client } = pg;
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("ERROR: DATABASE_URL is required.");
  process.exit(1);
}

const client = new Client({ connectionString });
function ok(message) { console.log(`OK: ${message}`); }

try {
  await client.connect();
  ok("PostgreSQL connection established.");

  for (const table of ["Permission", "Role", "RolePermission", "CompanyUserRole"]) {
    const result = await client.query(`SELECT to_regclass('public."${table}"') AS name`);
    if (!result.rows[0]?.name) throw new Error(`${table} table does not exist.`);
  }
  ok("RBAC tables exist.");

  const permissionCount = Number((await client.query('SELECT count(*)::int AS count FROM "Permission"')).rows[0].count);
  if (permissionCount < 30) throw new Error(`Expected RBAC permission catalog, found ${permissionCount}.`);
  ok(`Permission catalog loaded (${permissionCount} permissions).`);

  const missingAssignments = await client.query(`
    SELECT cu."id"
    FROM "CompanyUser" cu
    LEFT JOIN "CompanyUserRole" cur ON cur."companyUserId" = cu."id"
    WHERE cur."companyUserId" IS NULL
    LIMIT 1
  `);
  if (missingAssignments.rowCount) throw new Error("At least one existing membership has no RBAC role assignment.");
  ok("Existing memberships have RBAC role assignments.");

  const ownerMissing = await client.query(`
    SELECT p."key"
    FROM "Permission" p
    WHERE NOT EXISTS (
      SELECT 1 FROM "Role" r
      JOIN "RolePermission" rp ON rp."roleId" = r."id"
      WHERE r."key" = 'OWNER' AND rp."permissionId" = p."id"
    )
    LIMIT 1
  `);
  if (ownerMissing.rowCount) throw new Error(`OWNER is missing permission ${ownerMissing.rows[0].key}.`);
  ok("OWNER roles include the complete permission catalog.");

  const adminCanManageRoles = await client.query(`
    SELECT 1 FROM "Role" r
    JOIN "RolePermission" rp ON rp."roleId" = r."id"
    JOIN "Permission" p ON p."id" = rp."permissionId"
    WHERE r."key"='ADMIN' AND p."key"='roles.manage' LIMIT 1
  `);
  if (adminCanManageRoles.rowCount) throw new Error("ADMIN unexpectedly has roles.manage.");
  ok("Vertical privilege boundary for roles.manage is present.");

  await client.query("BEGIN");
  const suffix = Date.now().toString(36);
  const userId = `rbac_user_${suffix}`;
  const companyA = `rbac_a_${suffix}`;
  const companyB = `rbac_b_${suffix}`;
  const membershipA = `rbac_membership_${suffix}`;
  const roleB = `rbac_role_${suffix}`;

  await client.query(`INSERT INTO "user" ("id","email","name","emailVerified","createdAt","updatedAt") VALUES ($1,$2,'RBAC test',false,NOW(),NOW())`, [userId, `${suffix}@rbac.test`]);
  await client.query(`INSERT INTO "Company" ("id","name","slug","createdAt","updatedAt") VALUES ($1,'RBAC A',$2,NOW(),NOW()),($3,'RBAC B',$4,NOW(),NOW())`, [companyA, `rbac-a-${suffix}`, companyB, `rbac-b-${suffix}`]);
  await client.query(`INSERT INTO "CompanyUser" ("id","userId","companyId","role","status","createdAt","updatedAt") VALUES ($1,$2,$3,'MEMBER','ACTIVE',NOW(),NOW())`, [membershipA, userId, companyA]);
  await client.query(`INSERT INTO "Role" ("id","companyId","key","name","isSystem","createdAt","updatedAt") VALUES ($1,$2,'TEST','Test',false,NOW(),NOW())`, [roleB, companyB]);

  await client.query("SAVEPOINT cross_company");
  let blocked = false;
  try {
    await client.query(`INSERT INTO "CompanyUserRole" ("companyUserId","roleId","companyId","assignedAt") VALUES ($1,$2,$3,NOW())`, [membershipA, roleB, companyA]);
  } catch {
    blocked = true;
    await client.query("ROLLBACK TO SAVEPOINT cross_company");
  }
  if (!blocked) throw new Error("Cross-company role assignment was accepted.");
  ok("Database rejects cross-company role assignments.");

  await client.query("ROLLBACK");
  ok("RBAC smoke data rolled back; no test data was persisted.");

  console.log("\nRBAC prerequisites look consistent.");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(`\nERROR: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
