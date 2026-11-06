import pg from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL no configurada.");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  console.log("Yacare platform admin check\n");

  const enumResult = await client.query("SELECT enumlabel FROM pg_enum e JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typname='PlatformRole' ORDER BY enumsortorder");
  const labels = enumResult.rows.map((row) => row.enumlabel);
  if (!labels.includes("USER") || !labels.includes("PLATFORM_ADMIN")) throw new Error("PlatformRole incompleto.");
  console.log("OK: PlatformRole enum disponible.");

  const columnResult = await client.query("SELECT 1 FROM information_schema.columns WHERE table_name='user' AND column_name='platformRole'");
  if (!columnResult.rowCount) throw new Error("user.platformRole no existe.");
  console.log("OK: user.platformRole disponible.");

  const registryResult = await client.query('SELECT COUNT(*)::int AS count FROM "Company" c LEFT JOIN "TenantConnection" tc ON tc."companyId"=c.id LEFT JOIN "Subscription" s ON s."companyId"=c.id WHERE tc.id IS NULL OR s.id IS NULL');
  if (registryResult.rows[0].count !== 0) throw new Error("Hay empresas sin TenantConnection o Subscription.");
  console.log("OK: todas las empresas tienen control-plane registry.");

  const ownerlessResult = await client.query('SELECT COUNT(*)::int AS count FROM "Company" c WHERE NOT EXISTS (SELECT 1 FROM "CompanyUser" cu WHERE cu."companyId"=c.id AND cu.role=\'OWNER\' AND cu.status=\'ACTIVE\') AND NOT EXISTS (SELECT 1 FROM "CompanyInvitation" ci WHERE ci."companyId"=c.id AND ci.role=\'OWNER\' AND ci.status=\'PENDING\')');
  console.log(`INFO: empresas sin OWNER activo ni invitación OWNER pendiente: ${ownerlessResult.rows[0].count}.`);

  const platformAdmins = await client.query('SELECT COUNT(*)::int AS count FROM "user" WHERE "platformRole"=\'PLATFORM_ADMIN\'');
  console.log(`INFO: PLATFORM_ADMIN configurados: ${platformAdmins.rows[0].count}.`);
  console.log("\nPlatform admin prerequisites look consistent.");
} finally {
  await client.end();
}
