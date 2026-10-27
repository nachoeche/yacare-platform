import pg from "pg";

const { Client } = pg;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exitCode = 1;
}

function parseOrigins(value) {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const databaseUrl = process.env.DATABASE_URL;
const baseUrl = process.env.BETTER_AUTH_URL;
const secret = process.env.BETTER_AUTH_SECRET;
const trustedOrigins = parseOrigins(process.env.BETTER_AUTH_TRUSTED_ORIGINS);

console.log("Yacare authentication check\n");

if (!databaseUrl) fail("DATABASE_URL is not defined.");
if (!baseUrl) fail("BETTER_AUTH_URL is not defined.");
if (!secret) fail("BETTER_AUTH_SECRET is not defined.");
if (secret && secret.length < 32) {
  fail("BETTER_AUTH_SECRET must contain at least 32 characters.");
}

if (baseUrl) {
  try {
    const parsedBaseUrl = new URL(baseUrl);
    console.log(`Base URL: ${parsedBaseUrl.origin}`);
  } catch {
    fail("BETTER_AUTH_URL is not a valid absolute URL.");
  }
}

for (const origin of trustedOrigins) {
  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.origin !== origin.replace(/\/$/, "")) {
      fail(`Trusted origin must not contain a path: ${origin}`);
    }
  } catch {
    fail(`Invalid trusted origin: ${origin}`);
  }
}

console.log(
  `Trusted origins: ${trustedOrigins.length > 0 ? trustedOrigins.join(", ") : "only BETTER_AUTH_URL"}`
);

if (!databaseUrl) {
  process.exit();
}

const client = new Client({ connectionString: databaseUrl });

try {
  await client.connect();
  console.log("Database: connected");

  const requiredTables = ["user", "session", "account", "verification"];
  const tableResult = await client.query(
    `SELECT table_name
       FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = ANY($1::text[])`,
    [requiredTables]
  );

  const existingTables = new Set(tableResult.rows.map((row) => row.table_name));

  for (const table of requiredTables) {
    if (!existingTables.has(table)) {
      fail(`Better Auth table is missing: ${table}`);
    }
  }

  const issuerResult = await client.query(
    `SELECT is_nullable
       FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'account'
        AND column_name = 'issuer'`
  );

  if (issuerResult.rowCount > 0) {
    const isNullable = issuerResult.rows[0].is_nullable === "YES";

    if (!isNullable) {
      fail(
        'account.issuer exists as NOT NULL. Better Auth 1.7.3+ no longer writes this field; relax/remove the old 1.7.0-1.7.2 migration before sign-up/account linking.'
      );
    } else {
      console.log("Compatibility: legacy account.issuer column is nullable");
    }
  } else {
    console.log("Compatibility: account schema matches Better Auth 1.7.3+");
  }

  if (existingTables.has("account")) {
    const credentialResult = await client.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE password IS NULL)::int AS missing_password
       FROM account
       WHERE "providerId" = 'credential'`
    );

    const { total, missing_password: missingPassword } = credentialResult.rows[0];
    console.log(`Credential accounts: ${total}`);

    if (missingPassword > 0) {
      fail(`${missingPassword} credential account(s) have no password hash.`);
    }
  }

  if (existingTables.has("session")) {
    const sessionResult = await client.query(
      `SELECT COUNT(*)::int AS active
         FROM session
        WHERE "expiresAt" > NOW()`
    );

    console.log(`Active sessions: ${sessionResult.rows[0].active}`);
  }
} catch (error) {
  fail(`Database check failed: ${error instanceof Error ? error.message : String(error)}`);
} finally {
  await client.end().catch(() => undefined);
}

if (!process.exitCode) {
  console.log("\nAuthentication prerequisites look consistent.");
}
