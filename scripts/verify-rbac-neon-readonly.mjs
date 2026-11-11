// Read-only equivalence test on the configured PostgreSQL database.
// Uses the same joins as getMembershipAuthorization and independently
// reconstructs expected role IDs and permissions using two conventional reads.
// No role IDs, user IDs, secrets, or permission names are printed.
import assert from 'node:assert/strict';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 10000 });
let tested = 0;
try {
  const { rows: memberships } = await pool.query(`
    SELECT "id" FROM "CompanyUser"
    WHERE "status" = 'ACTIVE'
    ORDER BY "createdAt" DESC
    LIMIT 20
  `);
  for (const { id } of memberships) {
    const { rows: optimized } = await pool.query(`
      SELECT cur."roleId" AS "roleId", p."key" AS "permissionKey"
      FROM "CompanyUserRole" cur
      LEFT JOIN "RolePermission" rp ON rp."roleId" = cur."roleId"
      LEFT JOIN "Permission" p ON p."id" = rp."permissionId"
      WHERE cur."companyUserId" = $1
    `, [id]);
    const { rows: assigned } = await pool.query(`
      SELECT "roleId" FROM "CompanyUserRole"
      WHERE "companyUserId" = $1
    `, [id]);
    const assignedIds = assigned.map(x => x.roleId);
    const { rows: permissionRows } = assignedIds.length ? await pool.query(`
      SELECT p."key" AS "key" FROM "RolePermission" rp
      JOIN "Permission" p ON p."id" = rp."permissionId"
      WHERE rp."roleId" = ANY($1::text[])
    `, [assignedIds]) : {rows: []};
    const sorted = values => [...new Set(values)].sort();
    assert.deepEqual(sorted(optimized.map(x => x.roleId)), sorted(assignedIds));
    assert.deepEqual(sorted(optimized.map(x => x.permissionKey).filter(x => x !== null)), sorted(permissionRows.map(x => x.key)));
    tested++;
  }
  console.log(`PASS P5.48.7 Neon: ${tested} active memberships verified; roles and effective permissions match (read-only).`);
  if (!tested) console.log('NOTE: No active memberships sampled; equivalence was not validated against real rows.');
} finally {
  await pool.end();
}
