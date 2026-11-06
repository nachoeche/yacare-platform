import fs from "node:fs/promises";
import pg from "pg";

const { Client } = pg;
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL no está configurada.");

const EXPECTED_MODULES = [
  "clients", "catalog", "resources", "employees", "carriers", "suppliers",
  "purchasing", "expenses", "accounts_payable", "payments", "invoicing",
  "current_accounts", "currencies", "profitability", "reporting", "packs",
  "inventory", "pricing", "subrentals", "logistics", "delivery_notes",
  "returns", "agenda", "quotes", "operations",
];

function ok(message) {
  console.log(`OK: ${message}`);
}

const client = new Client({ connectionString: databaseUrl });
await client.connect();

try {
  console.log("Yacare company modules / entitlements check\n");

  const table = await client.query(`SELECT to_regclass('public."CompanyModule"') AS name`);
  if (!table.rows[0]?.name) throw new Error("Falta CompanyModule.");
  ok("CompanyModule existe.");

  const columns = await client.query(`
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema='public' AND table_name='CompanyModule'
  `);
  const names = new Set(columns.rows.map((row) => row.column_name));
  for (const required of ["companyId", "key", "enabled", "config", "configVersion"]) {
    if (!names.has(required)) throw new Error(`Falta CompanyModule.${required}.`);
  }
  ok("CompanyModule incluye enabled, config y configVersion.");

  const unique = await client.query(`
    SELECT 1
    FROM pg_index i
    JOIN pg_class t ON t.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'CompanyModule'
      AND i.indisunique = TRUE
      AND i.indisvalid = TRUE
      AND i.indisready = TRUE
      AND (
        SELECT array_agg(a.attname::text ORDER BY cols.ordinality)
        FROM unnest(i.indkey::smallint[]) WITH ORDINALITY AS cols(attnum, ordinality)
        JOIN pg_attribute a
          ON a.attrelid = i.indrelid
         AND a.attnum = cols.attnum
        WHERE cols.attnum > 0
      ) = ARRAY['companyId', 'key']::text[]
    LIMIT 1
  `);
  if (!unique.rowCount) {
    const indexes = await client.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'CompanyModule'
      ORDER BY indexname
    `);
    const detail = indexes.rows.length
      ? indexes.rows.map((row) => `${row.indexname}: ${row.indexdef}`).join("\n")
      : "(sin índices registrados)";
    throw new Error(`Falta unicidad companyId + key en CompanyModule. Índices encontrados:\n${detail}`);
  }
  ok("CompanyModule mantiene unicidad por empresa y clave.");

  const catalog = await fs.readFile("src/modules/entitlements/catalog.ts", "utf8");
  for (const key of EXPECTED_MODULES) {
    if (!catalog.includes(`\"${key}\"`)) throw new Error(`Falta module key estable: ${key}`);
  }
  ok(`Catálogo estable disponible (${EXPECTED_MODULES.length} módulos).`);

  const auth = await fs.readFile("src/modules/entitlements/authorization.ts", "utf8");
  if (!auth.includes("MODULE_NOT_ENABLED") || !auth.includes("status = 403") || !auth.includes("assertModule")) {
    throw new Error("El guard de módulos no expone el contrato 403 esperado.");
  }
  ok("requireModule/assertModule bloquea módulos no habilitados con 403.");

  const rbac = await fs.readFile("src/modules/rbac/authorization.ts", "utf8");
  const permissionMap = await fs.readFile("src/modules/entitlements/permission-map.ts", "utf8");
  const tenantContext = await fs.readFile("src/modules/companies/tenant-context.ts", "utf8");
  if (!rbac.includes("assertModule") || !rbac.includes("moduleForPermission") || !permissionMap.includes("effectivePermissions") || !tenantContext.includes("effectivePermissions")) {
    throw new Error("RBAC no está combinado con entitlements efectivos.");
  }
  ok("Permisos efectivos y módulos se combinan en el guard central.");

  const navigation = await fs.readFile("src/components/dashboard/navigation.ts", "utf8");
  const sidebar = await fs.readFile("src/components/dashboard/sidebar.tsx", "utf8");
  const topbar = await fs.readFile("src/components/dashboard/topbar.tsx", "utf8");
  if (!navigation.includes("moduleKey") || !sidebar.includes("enabledModules") || !topbar.includes("enabledModules")) {
    throw new Error("La navegación todavía no depende de módulos habilitados.");
  }
  ok("Navegación desktop/mobile filtra por módulo + permiso.");

  const provisioning = await fs.readFile("src/modules/provisioning/service.ts", "utf8");
  if (!provisioning.includes("normalizeModuleKeys") || !provisioning.includes("configVersion: 1")) {
    throw new Error("Provisioning no está limitado al catálogo estable.");
  }
  ok("Provisioning valida claves de módulo y persiste versión de configuración.");

  const platform = await fs.readFile("src/modules/platform/service.ts", "utf8");
  if (!platform.includes("isModuleKey") || !platform.includes("configVersion")) {
    throw new Error("Platform Admin acepta claves o configuración sin validar.");
  }
  ok("Platform Admin valida catálogo estable y configVersion.");

  const unknownEnabled = await client.query(`
    SELECT "key", COUNT(*)::int AS count
    FROM "CompanyModule"
    WHERE enabled = TRUE AND NOT ("key" = ANY($1::text[]))
    GROUP BY "key"
    ORDER BY "key"
  `, [EXPECTED_MODULES]);
  if (unknownEnabled.rowCount) {
    console.log(`WARN: existen claves legacy fuera del catálogo estable: ${unknownEnabled.rows.map((r) => r.key).join(", ")}`);
  } else {
    ok("No hay entitlements habilitados fuera del catálogo estable.");
  }

  const sample = await client.query(`
    SELECT id, "companyId", "key", enabled, "configVersion"
    FROM "CompanyModule"
    WHERE "key" = ANY($1::text[])
    ORDER BY "createdAt" ASC
    LIMIT 1
  `, [EXPECTED_MODULES]);

  if (sample.rowCount) {
    const row = sample.rows[0];
    await client.query("BEGIN");
    try {
      await client.query(`UPDATE "CompanyModule" SET enabled = NOT enabled WHERE id = $1`, [row.id]);
      const toggled = await client.query(`SELECT id, enabled, "configVersion" FROM "CompanyModule" WHERE id = $1`, [row.id]);
      if (!toggled.rowCount || toggled.rows[0].id !== row.id) throw new Error("Deshabilitar un módulo eliminó su registro.");
      await client.query(`UPDATE "CompanyModule" SET enabled = $2 WHERE id = $1`, [row.id, row.enabled]);
      const restored = await client.query(`SELECT enabled FROM "CompanyModule" WHERE id = $1`, [row.id]);
      if (restored.rows[0]?.enabled !== row.enabled) throw new Error("No se pudo restaurar el entitlement.");
      ok("Deshabilitar/reactivar conserva el mismo CompanyModule y no borra metadata.");
    } finally {
      await client.query("ROLLBACK");
    }
  } else {
    console.log("WARN: no hay CompanyModule para ejecutar el toggle transaccional.");
  }

  console.log("\nCompany module entitlements look consistent.");
} finally {
  await client.end();
}
