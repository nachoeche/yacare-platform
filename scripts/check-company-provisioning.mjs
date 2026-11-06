import pg from "pg";
import fs from "node:fs/promises";

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL no está configurada.");

const client = new Client({ connectionString: databaseUrl });
await client.connect();

try {
  console.log("Yacare controlled company provisioning check\n");

  const table = await client.query(`SELECT to_regclass('public."CompanyProvisioning"') AS name`);
  if (!table.rows[0]?.name) throw new Error("Falta CompanyProvisioning.");
  console.log("OK: CompanyProvisioning existe.");

  const columns = await client.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema='public' AND table_name='CompanyProvisioning'
  `);
  const names = new Set(columns.rows.map((row) => row.column_name));
  for (const required of ["requestKey", "status", "actorUserId", "companyId", "companyName", "ownerEmail", "planKey", "requestedModules", "errorMessage", "completedAt"]) {
    if (!names.has(required)) throw new Error(`Falta CompanyProvisioning.${required}.`);
  }
  console.log("OK: metadata e idempotencia de provisioning disponibles.");

  const uniqueRequestKey = await client.query(`
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public' AND tablename='CompanyProvisioning'
      AND indexdef ILIKE '%UNIQUE%' AND indexdef ILIKE '%"requestKey"%'
  `);
  if (!uniqueRequestKey.rowCount) throw new Error("requestKey no posee restricción única.");
  console.log("OK: requestKey es único para proteger retries.");

  const route = await fs.readFile("src/app/api/onboarding/company/route.ts", "utf8");
  if (!route.includes("COMPANY_PROVISIONING_REQUIRED") || !route.includes("403")) {
    throw new Error("El onboarding público todavía permite crear Company.");
  }
  console.log("OK: creación pública de Company bloqueada fail-safe.");

  const register = await fs.readFile("src/app/register/page.tsx", "utf8");
  if (!register.includes("!inviteToken") || register.includes('/api/onboarding/company')) {
    throw new Error("Register no quedó limitado al flujo por invitación.");
  }
  console.log("OK: registro público requiere invitación.");

  const service = await fs.readFile("src/modules/provisioning/service.ts", "utf8");
  for (const expected of ["requestKey", 'status: "PROVISIONING"', 'status: "ACTIVE"', "companyModule.createMany", "ensureSystemRolesForCompany", "companyInvitation.create", "PLATFORM_COMPANY_PROVISION"]) {
    if (!service.includes(expected)) throw new Error(`Falta regla de provisioning: ${expected}`);
  }
  console.log("OK: provisioning centraliza tenant, subscription, RBAC, módulos y OWNER.");

  const partial = await client.query(`
    SELECT COUNT(*)::int AS count
    FROM "CompanyProvisioning" p
    WHERE p.status='SUCCEEDED' AND p."companyId" IS NULL
  `);
  if (partial.rows[0].count !== 0) throw new Error("Hay provisionings SUCCEEDED sin Company asociada.");
  console.log("OK: no hay provisionings exitosos sin Company.");

  console.log("\nControlled company provisioning prerequisites look consistent.");
} finally {
  await client.end();
}
