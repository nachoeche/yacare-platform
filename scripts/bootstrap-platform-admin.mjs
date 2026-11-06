import { randomUUID } from "node:crypto";
import pg from "pg";

const email = String(process.argv[2] ?? "").trim().toLowerCase();
if (!email) {
  console.error("Uso: npm run platform-admin:bootstrap -- admin@empresa.com");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("DATABASE_URL no configurada.");
  process.exit(1);
}

const client = new pg.Client({ connectionString });
await client.connect();
try {
  await client.query("BEGIN");
  const userResult = await client.query('SELECT id, email, name, "platformRole" FROM "user" WHERE lower(email) = $1 LIMIT 1', [email]);
  if (!userResult.rowCount) throw new Error(`No existe un usuario con email ${email}.`);
  const user = userResult.rows[0];
  await client.query('UPDATE "user" SET "platformRole" = \'PLATFORM_ADMIN\', "updatedAt" = NOW() WHERE id = $1', [user.id]);
  await client.query(
    'INSERT INTO "AuditLog" (id, "companyId", "userId", action, "entityType", "entityId", after, metadata, "createdAt") VALUES ($1, NULL, $2, $3, $4, $2, $5::jsonb, $6::jsonb, NOW())',
    [
      randomUUID(),
      user.id,
      "PLATFORM_ADMIN_BOOTSTRAP",
      "User",
      JSON.stringify({ email: user.email, platformRole: "PLATFORM_ADMIN" }),
      JSON.stringify({ source: "bootstrap-platform-admin.mjs" }),
    ]
  );
  await client.query("COMMIT");
  console.log(`OK: ${user.email} ahora es PLATFORM_ADMIN.`);
} catch (error) {
  await client.query("ROLLBACK");
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await client.end();
}
