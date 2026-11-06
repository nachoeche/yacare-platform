import crypto from "node:crypto";
import pg from "pg";

const { Client } = pg;

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

function ok(message) {
  console.log(`OK: ${message}`);
}

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  fail("DATABASE_URL is not defined.");
  process.exit();
}

const client = new Client({ connectionString: databaseUrl });

try {
  await client.connect();
  ok("PostgreSQL connection established.");

  const required = await client.query(`
    SELECT
      to_regclass('public."CompanyInvitation"') AS invitation_table,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'user' AND column_name = 'activeCompanyId'
      ) AS active_company_column,
      EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'CompanyUser' AND column_name = 'lastAccessedAt'
      ) AS last_accessed_column
  `);

  const row = required.rows[0];

  if (!row.invitation_table) fail("CompanyInvitation table is missing. Run the Prisma migration.");
  else ok("CompanyInvitation table exists.");

  if (!row.active_company_column) fail("user.activeCompanyId is missing.");
  else ok("user.activeCompanyId exists.");

  if (!row.last_accessed_column) fail("CompanyUser.lastAccessedAt is missing.");
  else ok("CompanyUser.lastAccessedAt exists.");

  if (process.exitCode) process.exit();

  await client.query("BEGIN");

  const suffix = crypto.randomUUID().replaceAll("-", "");
  const userId = `tenant_test_user_${suffix}`;
  const companyA = `tenant_test_company_a_${suffix}`;
  const companyB = `tenant_test_company_b_${suffix}`;
  const membershipA = `tenant_test_membership_a_${suffix}`;
  const membershipB = `tenant_test_membership_b_${suffix}`;
  const invitationId = `tenant_test_invitation_${suffix}`;
  const tokenHash = crypto.createHash("sha256").update(`token_${suffix}`).digest("hex");

  await client.query(
    `INSERT INTO "user" ("id", "email", "name", "emailVerified", "createdAt", "updatedAt") VALUES ($1, $2, $3, false, NOW(), NOW())`,
    [userId, `${suffix}@tenant-test.invalid`, "Tenant Test"]
  );

  await client.query(
    `INSERT INTO "Company" ("id", "name", "slug", "createdAt", "updatedAt") VALUES ($1, 'Tenant A', $3, NOW(), NOW()), ($2, 'Tenant B', $4, NOW(), NOW())`,
    [companyA, companyB, `tenant-a-${suffix}`, `tenant-b-${suffix}`]
  );

  await client.query(
    `INSERT INTO "CompanyUser" ("id", "userId", "companyId", "role", "status", "createdAt", "updatedAt") VALUES ($1, $3, $4, 'OWNER', 'ACTIVE', NOW(), NOW()), ($2, $3, $5, 'MEMBER', 'ACTIVE', NOW(), NOW())`,
    [membershipA, membershipB, userId, companyA, companyB]
  );

  const memberships = await client.query(
    `SELECT COUNT(*)::int AS count FROM "CompanyUser" WHERE "userId" = $1 AND "status" = 'ACTIVE'`,
    [userId]
  );

  if (memberships.rows[0].count !== 2) fail("A user could not keep multiple active company memberships.");
  else ok("One user can belong to multiple companies without duplication.");

  await client.query(`UPDATE "user" SET "activeCompanyId" = $2 WHERE "id" = $1`, [userId, companyB]);
  const active = await client.query(`SELECT "activeCompanyId" FROM "user" WHERE "id" = $1`, [userId]);

  if (active.rows[0].activeCompanyId !== companyB) fail("Active company persistence failed.");
  else ok("Active company can be persisted for the user.");

  await client.query(
    `INSERT INTO "CompanyInvitation" ("id", "companyId", "email", "role", "tokenHash", "status", "expiresAt", "invitedById", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'MEMBER', $4, 'PENDING', NOW() + INTERVAL '72 hours', $5, NOW(), NOW())`,
    [invitationId, companyA, `invite-${suffix}@tenant-test.invalid`, tokenHash, userId]
  );
  ok("Invitation schema accepts a hashed, expiring, company-scoped invitation.");

  let duplicateRejected = false;
  try {
    await client.query(
      `INSERT INTO "CompanyUser" ("id", "userId", "companyId", "role", "status", "createdAt", "updatedAt") VALUES ($1, $2, $3, 'MEMBER', 'ACTIVE', NOW(), NOW())`,
      [`duplicate_${suffix}`, userId, companyA]
    );
  } catch {
    duplicateRejected = true;
  }

  if (!duplicateRejected) fail("Duplicate membership was not rejected.");
  else ok("Duplicate user/company membership is rejected by the database.");

  await client.query("ROLLBACK");
  ok("Integration smoke data rolled back; no test data was persisted.");
} catch (error) {
  try { await client.query("ROLLBACK"); } catch {}
  fail(error instanceof Error ? error.message : String(error));
} finally {
  await client.end();
}
