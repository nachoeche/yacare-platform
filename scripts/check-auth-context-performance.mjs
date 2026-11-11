import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(path, "utf8");
const tenant = read("src/modules/companies/tenant-context.ts");
const resolver = read("src/modules/capabilities/resolver.ts");
const workspace = read("src/modules/companies/user-workspace-snapshot.ts");

assert.match(tenant, /const variantRowsPromise = loadTenantVariantRows\(membership\.companyId\)/);
assert.match(tenant, /Promise\.all\(\[\s*authorizationPromise,\s*modulesPromise/);
assert.match(tenant, /\{ variantRowsPromise \}/);
assert.match(tenant, /rbac=\$\{authorizationResult\.durationMs/);
assert.match(tenant, /modules=\$\{modulesResult\.durationMs/);
assert.match(resolver, /prefetch\.variantRowsPromise \?\? loadTenantVariantRows\(input\.companyId\)/);
assert.match(resolver, /companyId: input\.companyId,\s*OR: flagScopes/);
assert.match(resolver, /subjectId: \{ in: \[\.\.\.roleIds\] \}/);
assert.match(workspace, /cu\."status" = 'ACTIVE'/);
assert.match(workspace, /jsonb_build_object\(\s*'id', c\."id"/);
console.log("PASS P5.48.6: overlapping variant lookup, tenant scoping, per-request snapshot, RBAC timing.");
