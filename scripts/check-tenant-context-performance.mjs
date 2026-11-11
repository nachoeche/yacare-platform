import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const context = readFileSync("src/modules/companies/tenant-context.ts", "utf8");
const layout = readFileSync("src/app/dashboard/layout.tsx", "utf8");
const snapshot = readFileSync("src/modules/companies/user-workspace-snapshot.ts", "utf8");

assert.match(snapshot, /cache\(async \(userId: string\)/);
assert.match(snapshot, /cu\."status" = 'ACTIVE'/);
assert.match(context, /getUserWorkspaceSnapshot\(userId\)/);
assert.match(context, /user\.companies\.find\(\(item\) => item\.companyId === user\.activeCompanyId\)/);
assert.match(context, /user\.companies\[0\]/);
assert.match(context, /prisma\.\$transaction\(\[/);
assert.match(layout, /getUserWorkspaceSnapshot\(session\.user\.id\)/);
assert.doesNotMatch(layout, /prisma\.user\.findUnique/);
console.log("PASS P5.48.5: request-scoped workspace snapshot; active-company fallback preserved; layout reuses the read.");
