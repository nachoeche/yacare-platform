import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workspace = readFileSync('src/modules/companies/user-workspace-snapshot.ts', 'utf8');
const tenant = readFileSync('src/modules/companies/tenant-context.ts', 'utf8');
const rbac = readFileSync('src/modules/rbac/service.ts', 'utf8');
const prisma = readFileSync('src/lib/prisma.ts', 'utf8');
assert.match(workspace, /export const getUserWorkspaceSnapshot = cache/);
assert.match(workspace, /prisma\.\$queryRaw/);
assert.match(workspace, /cu\."status" = 'ACTIVE'/);
assert.match(workspace, /ORDER BY cu\."role" ASC, cu\."createdAt" ASC/);
assert.match(workspace, /LEFT JOIN "UserPreference"/);
assert.match(workspace, /WHERE u\."id" = \$\{userId\}/);
assert.match(tenant, /getUserWorkspaceSnapshot\(userId\)/);
assert.match(tenant, /getMembershipAuthorization\(membership\.id\)/);
assert.match(rbac, /prisma\.\$queryRaw/);
assert.match(prisma, /YACARE_DB_POOL_MAX/);
console.log('PASS final Neon structural check: single workspace query, active memberships, session-scoped cache, RBAC and bounded pool.');
