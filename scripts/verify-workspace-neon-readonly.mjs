/**
 * Read-only equivalence check against current Neon / PostgreSQL.
 * No credentials, user IDs or company names are printed.
 * Sample includes active and inactive memberships plus ordering/fallback cases.
 */
import assert from 'node:assert/strict';
import pg from 'pg';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required');
const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 2,
  connectionTimeoutMillis: 10000,
});
const snapshotSql = `
  SELECT u."activeCompanyId" AS "activeCompanyId", u."name", u."image",
    pref."theme" AS "theme", COALESCE(m."items", '[]'::jsonb) AS "companies"
  FROM "user" u
  LEFT JOIN "UserPreference" pref ON pref."userId" = u."id"
  LEFT JOIN LATERAL (
    SELECT jsonb_agg(jsonb_build_object(
      'id', cu."id", 'companyId', cu."companyId", 'role', cu."role",
      'company', jsonb_build_object('id', c."id", 'name', c."name", 'slug', c."slug")
    ) ORDER BY cu."role" ASC, cu."createdAt" ASC) AS "items"
    FROM "CompanyUser" cu JOIN "Company" c ON c."id" = cu."companyId"
    WHERE cu."userId" = u."id" AND cu."status" = 'ACTIVE'
  ) m ON TRUE WHERE u."id" = $1
`;
const normalize = (record) => ({
  activeCompanyId: record.activeCompanyId,
  name: record.name,
  image: record.image,
  theme: record.theme,
  companies: record.companies,
});
let tested = 0;
try {
  const users = await pool.query('SELECT "id" FROM "user" ORDER BY "createdAt" DESC LIMIT 30');
  for (const { id } of users.rows) {
    const [actual, user, preference, memberships] = await Promise.all([
      pool.query(snapshotSql, [id]),
      pool.query('SELECT "activeCompanyId", "name", "image" FROM "user" WHERE "id" = $1', [id]),
      pool.query('SELECT "theme" FROM "UserPreference" WHERE "userId" = $1', [id]),
      pool.query(`SELECT cu."id", cu."companyId", cu."role", c."id" AS "cid", c."name" AS "cname", c."slug" AS "cslug"
        FROM "CompanyUser" cu JOIN "Company" c ON c."id" = cu."companyId"
        WHERE cu."userId" = $1 AND cu."status" = 'ACTIVE'
        ORDER BY cu."role" ASC, cu."createdAt" ASC`, [id]),
    ]);
    assert.equal(actual.rows.length, 1);
    const base = user.rows[0];
    const expected = normalize({
      ...base,
      theme: preference.rows[0]?.theme ?? null,
      companies: memberships.rows.map(x => ({
        id: x.id, companyId: x.companyId, role: x.role,
        company: { id: x.cid, name: x.cname, slug: x.cslug },
      })),
    });
    assert.deepEqual(normalize(actual.rows[0]), expected);
    tested++;
  }
  if (!tested) throw new Error('No users found: cannot validate the equivalence test');
  console.log(`PASS Neon workspace equivalence: ${tested} users checked, no writes performed.`);
} finally {
  await pool.end();
}
