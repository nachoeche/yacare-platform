import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const auth = read("src/lib/auth.ts");
const schema = read("prisma/schema.prisma");
const storage = read("src/modules/documents/storage.ts");
assert.match(auth, /storage:\s*["']database["']/);
assert.match(auth, /enabled:\s*true[\s\S]*?storage:\s*["']database["']/);
assert.match(auth, /"\/sign-in\/email"/);
assert.match(schema, /model RateLimit\s*\{/);
assert.match(schema, /lastRequest\s+BigInt/);
assert.match(storage, /process\.env\.VERCEL/);
assert.ok(existsSync(new URL("../prisma/migrations/20261107180000_add_auth_rate_limit/migration.sql", import.meta.url)));
console.log("OK: release security structural checks passed");
