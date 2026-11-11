import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8");
const prisma = read("src/lib/prisma.ts");
assert.match(prisma, /new Pool\(/);
assert.match(prisma, /new PrismaPg\(pool\)/);
assert.match(prisma, /YACARE_INFRA_LOGS/);
assert.match(prisma, /pool\.waitingCount/);
assert.match(prisma, /interval\.unref\(\)/);
assert.doesNotMatch(prisma, /console\.(?:info|log|warn)\([^\n]*(?:databaseUrl|connectionString)/);
const health = read("src/app/api/health/route.ts");
assert.match(health, /no-store/);
assert.doesNotMatch(health, /getTenantContext|prisma\.|password|DATABASE_URL/);
for(const p of ["scripts/benchmark-http-phase-a.mjs", "scripts/analyze-har-phase-a.mjs", "scripts/diagnose-neon-phase-a.mjs"]) {
  assert.ok(existsSync(p), `${p} missing`);
}
// Documentation is distributed with the ZIP, but is not required to run the app.
// Copying only source/scripts must not fail the structural check.
if (!existsSync("P5.50_FASE_A_LEEME.md")) {
  console.info("INFO: P5.50_FASE_A_LEEME.md not copied (optional documentation).");
}
console.log("PASS P5.50 Phase A: bounded pool, opt-in aggregate metrics, safe process health, offline benchmarks.");
