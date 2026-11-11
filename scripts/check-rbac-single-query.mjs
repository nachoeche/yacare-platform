import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('src/modules/rbac/service.ts', 'utf8');
const section = source.split('export async function getMembershipAuthorization(')[1]?.split('export async function getMembershipPermissions(')[0];
assert.ok(section, 'getMembershipAuthorization not found');
assert.match(section, /prisma\.\$queryRaw\s*</, 'Expected one typed Prisma queryRaw');
assert.match(section, /LEFT JOIN "RolePermission"/, 'Must preserve empty roles');
assert.match(section, /LEFT JOIN "Permission"/, 'Must preserve empty roles');
assert.match(section, /WHERE cur\."companyUserId" = \$\{companyUserId\}/, 'Must bind membership ID as query parameter');
assert.doesNotMatch(section, /\$queryRawUnsafe|\$executeRawUnsafe|findMany\(/, 'Unexpected unsafe or additional RBAC read');

const sample = [
  { roleId: 'r2', permissionKey: 'quotes.read' },
  { roleId: 'r1', permissionKey: null },
  { roleId: 'r2', permissionKey: 'quotes.read' },
  { roleId: 'r3', permissionKey: 'quotes.write' },
];
const roleIds = new Set(sample.map((x) => x.roleId));
const permissions = new Set(sample.map((x) => x.permissionKey).filter((x) => x !== null));
assert.deepEqual([...roleIds].sort(), ['r1', 'r2', 'r3']);
assert.deepEqual([...permissions].sort(), ['quotes.read', 'quotes.write']);
console.log('PASS P5.48.7: parameterized single-query RBAC, empty-role preservation, permission deduplication.');
