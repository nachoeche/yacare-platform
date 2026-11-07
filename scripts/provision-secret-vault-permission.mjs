import pg from "pg";
const { Client } = pg;
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL requerida.");
const db = new Client({ connectionString: process.env.DATABASE_URL });
try {
  await db.connect(); await db.query("BEGIN");
  const key = "integrations.secrets.manage";
  const result = await db.query(`INSERT INTO "Permission" (id,key,name,description,"createdAt","updatedAt") VALUES (md5(random()::text || clock_timestamp()::text),$1,$2,$3,NOW(),NOW()) ON CONFLICT (key) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,"updatedAt"=NOW() RETURNING id`, [key, "Administrar credenciales de integraciones", "Registrar, rotar y revocar secretos de integraciones."]);
  await db.query(`INSERT INTO "RolePermission" ("roleId","permissionId","createdAt") SELECT id,$1,NOW() FROM "Role" WHERE key='OWNER' ON CONFLICT ("roleId","permissionId") DO NOTHING`, [result.rows[0].id]);
  await db.query("COMMIT");
  console.log("P3.44 permission provisioned; only OWNER roles granted automatically.");
} catch (e) { await db.query("ROLLBACK"); throw e; }
finally { await db.end(); }
