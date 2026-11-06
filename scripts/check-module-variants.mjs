import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const { Client } = pg;
const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const ok = (message) => console.log(`OK: ${message}`);

console.log("\nYacare module variants / feature flags check\n");
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const tables = await client.query(`
    SELECT tablename FROM pg_tables
    WHERE schemaname = 'public' AND tablename IN ('ModuleVariant','FeatureFlag')
  `);
  const names = new Set(tables.rows.map((row) => row.tablename));
  if (!names.has("ModuleVariant") || !names.has("FeatureFlag")) throw new Error("Faltan tablas ModuleVariant/FeatureFlag.");
  ok("ModuleVariant y FeatureFlag existen.");

  const columns = await client.query(`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema='public' AND table_name IN ('ModuleVariant','FeatureFlag')
  `);
  const byTable = new Map();
  for (const row of columns.rows) {
    if (!byTable.has(row.table_name)) byTable.set(row.table_name, new Set());
    byTable.get(row.table_name).add(row.column_name);
  }
  for (const required of ["companyId","moduleKey","slotKey","variantKey","configVersion"]) {
    if (!byTable.get("ModuleVariant")?.has(required)) throw new Error(`ModuleVariant sin ${required}.`);
  }
  for (const required of ["companyId","key","scope","subjectId","enabled"]) {
    if (!byTable.get("FeatureFlag")?.has(required)) throw new Error(`FeatureFlag sin ${required}.`);
  }
  ok("Estructura de variantes y flags completa.");

  const variantUnique = await client.query(`
    SELECT 1
    FROM pg_index i
    JOIN pg_class t ON t.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname='public' AND t.relname='ModuleVariant' AND i.indisunique
      AND (SELECT string_agg(a.attname, ',' ORDER BY x.ordinality)
           FROM unnest(i.indkey) WITH ORDINALITY x(attnum, ordinality)
           JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=x.attnum) = 'companyId,slotKey'
    LIMIT 1
  `);
  if (!variantUnique.rowCount) throw new Error("Falta unicidad Company + variant slot.");
  ok("Una empresa mantiene una sola variante por slot.");

  const flagUnique = await client.query(`
    SELECT 1
    FROM pg_index i
    JOIN pg_class t ON t.oid = i.indrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    WHERE n.nspname='public' AND t.relname='FeatureFlag' AND i.indisunique
      AND (SELECT string_agg(a.attname, ',' ORDER BY x.ordinality)
           FROM unnest(i.indkey) WITH ORDINALITY x(attnum, ordinality)
           JOIN pg_attribute a ON a.attrelid=t.oid AND a.attnum=x.attnum) = 'companyId,key,scope,subjectId'
    LIMIT 1
  `);
  if (!flagUnique.rowCount) throw new Error("Falta unicidad Company + flag + scope + subject.");
  ok("Overrides de feature flags son únicos por scope.");

  const catalog = read("src/modules/capabilities/catalog.ts");
  if (!catalog.includes('defaultVariant: "standard"')) throw new Error("Falta default seguro STANDARD para variantes.");
  if (!catalog.includes("defaultEnabled: false")) throw new Error("Faltan defaults seguros OFF para flags piloto.");
  ok("Defaults seguros definidos en catálogo central.");

  const resolver = read("src/modules/capabilities/resolver.ts");
  if (!resolver.includes("userOverride ?? roleOverrides[roleOverrides.length - 1] ?? companyOverride")) throw new Error("Falta prioridad USER > ROLE > COMPANY.");
  if (!resolver.includes("!enabledModules.has(definition.moduleKey)")) throw new Error("Los flags no quedan subordinados al módulo contratado.");
  ok("Resolver central aplica prioridad y respeta entitlements.");

  const auth = read("src/modules/capabilities/authorization.ts");
  if (!auth.includes("requirePermission(input.permission")) throw new Error("Los flags podrían reemplazar RBAC.");
  if (!auth.includes("assertFeatureFlag")) throw new Error("Falta guard central de feature flag.");
  ok("Feature flags complementan RBAC y no lo reemplazan.");

  const platform = read("src/modules/platform/service.ts");
  if (!platform.includes("PLATFORM_MODULE_VARIANT_CHANGE") || !platform.includes("PLATFORM_FEATURE_FLAG_CHANGE")) throw new Error("Falta auditoría de cambios de capacidades.");
  ok("Cambios de variantes y flags quedan auditados.");

  const tenant = read("src/modules/companies/tenant-context.ts");
  if (!tenant.includes("resolveTenantCapabilities")) throw new Error("TenantContext no resuelve capacidades centralmente.");
  ok("TenantContext consume el resolver central de capacidades.");

  const invalidFlags = await client.query(`SELECT COUNT(*)::int AS count FROM "FeatureFlag" WHERE "scope"='COMPANY' AND "subjectId" <> ''`);
  if (invalidFlags.rows[0].count) throw new Error("Hay flags COMPANY con subjectId no vacío.");
  ok("Scopes COMPANY almacenados de forma consistente.");

  console.log("\nModule variants and feature flags look consistent.");
} finally {
  await client.end();
}
