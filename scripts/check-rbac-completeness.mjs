import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (relative) => fs.readFileSync(path.join(root, relative), "utf8");
const fail = (message) => { throw new Error(message); };
const ok = (message) => console.log(`OK: ${message}`);

console.log("\nYacare RBAC completeness check\n");

const permissions = read("src/modules/rbac/permissions.ts");
const permissionMap = read("src/modules/entitlements/permission-map.ts");
const rolesUi = read("src/components/rbac/roles-client.tsx");
const navigation = read("src/components/dashboard/navigation.ts");

const dedicated = [
  "pricing.read", "pricing.manage",
  "subrentals.read", "subrentals.manage",
  "logistics.read", "logistics.prepare",
  "delivery_notes.read", "delivery_notes.create", "delivery_notes.update", "delivery_notes.confirm", "delivery_notes.void",
  "returns.read", "returns.register", "returns.manage",
  "agenda.read",
];
for (const key of dedicated) {
  if (!permissions.includes(`\"${key}\"`)) fail(`Falta permiso dedicado ${key}.`);
}
ok("Los módulos previamente acoplados poseen permisos RBAC propios.");

for (const prefix of ["pricing.", "subrentals.", "logistics.", "delivery_notes.", "returns.", "agenda."]) {
  if (!permissionMap.includes(`\"${prefix}\"`)) fail(`Falta mapping de entitlement para ${prefix}`);
}
ok("Los permisos dedicados se filtran por el CompanyModule correcto.");

if (!rolesUi.includes("permission.description")) fail("La UI de Roles no muestra la descripción funcional del permiso.");
if (!rolesUi.includes("permission.sensitivity")) fail("La UI de Roles no distingue permisos sensibles.");
ok("Roles y permisos muestra descripción humana y sensibilidad desde el catálogo central.");

const navExpected = {
  PRICING: "pricing.read",
  SUBRENTALS: "subrentals.read",
  LOGISTICS: "logistics.read",
  DELIVERY_NOTES: "delivery_notes.read",
  RETURNS: "returns.read",
  AGENDA: "agenda.read",
};
for (const [moduleKey, permission] of Object.entries(navExpected)) {
  const modulePos = navigation.indexOf(`MODULE_KEYS.${moduleKey}`);
  if (modulePos < 0) fail(`Falta navegación para ${moduleKey}.`);
  const start = Math.max(0, navigation.lastIndexOf("{", modulePos));
  const chunk = navigation.slice(start, modulePos + 80);
  if (!chunk.includes(`permission: \"${permission}\"`)) fail(`${moduleKey} no usa ${permission} en navegación.`);
}
ok("La navegación usa permisos propios por módulo.");

const endpointExpectations = {
  "src/app/api/pricing/lists/route.ts": ["pricing.read", "pricing.manage"],
  "src/app/api/pricing/lists/[id]/route.ts": ["pricing.manage"],
  "src/app/api/subrentals/route.ts": ["subrentals.read", "subrentals.manage"],
  "src/app/api/subrentals/[id]/route.ts": ["subrentals.manage"],
  "src/app/api/logistics/operations/route.ts": ["logistics.read"],
  "src/app/api/logistics/operations/[id]/route.ts": ["logistics.prepare"],
  "src/app/api/logistics/operations/[id]/items/[catalogItemId]/route.ts": ["logistics.prepare"],
  "src/app/api/delivery-notes/route.ts": ["delivery_notes.read", "delivery_notes.create"],
  "src/app/api/delivery-notes/options/route.ts": ["delivery_notes.create"],
  "src/app/api/delivery-notes/[id]/route.ts": ["delivery_notes.read", "delivery_notes.update"],
  "src/app/api/delivery-notes/[id]/confirm/route.ts": ["delivery_notes.confirm"],
  "src/app/api/delivery-notes/[id]/void/route.ts": ["delivery_notes.void"],
  "src/app/api/delivery-notes/[id]/pdf/route.tsx": ["delivery_notes.read"],
  "src/app/api/returns/route.ts": ["returns.read", "returns.register"],
  "src/app/api/returns/action/route.ts": ["returns.manage"],
  "src/app/api/operations/agenda/route.ts": ["agenda.read"],
};
for (const [file, expected] of Object.entries(endpointExpectations)) {
  const source = read(file);
  for (const permission of expected) {
    if (!source.includes(`\"${permission}\"`)) fail(`${file} no exige ${permission}.`);
  }
}
ok("Los endpoints desacoplados exigen el permiso funcional esperado.");

const forbiddenBorrowed = [
  ["src/app/api/pricing", ["catalog.read", "catalog.update"]],
  ["src/app/api/subrentals", ["inventory.read", "inventory.adjust"]],
  ["src/app/api/logistics", ["operations.read", "operations.update"]],
  ["src/app/api/delivery-notes", ["operations.read", "operations.update", "inventory.adjust"]],
  ["src/app/api/returns", ["operations.read", "inventory.adjust"]],
];
function walk(dir) {
  const result = [];
  for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...walk(rel));
    else result.push(rel);
  }
  return result;
}
for (const [dir, oldPermissions] of forbiddenBorrowed) {
  for (const file of walk(dir)) {
    if (!/route\.(ts|tsx)$/.test(file)) continue;
    const source = read(file);
    for (const permission of oldPermissions) {
      if (source.includes(`\"${permission}\"`)) fail(`${file} todavía depende del permiso prestado ${permission}.`);
    }
  }
}
ok("No quedan permisos prestados en los módulos desacoplados.");

const sensitiveExpectations = {
  "src/app/api/purchasing/receipts/[receiptId]/confirm/route.ts": "purchasing.receive",
  "src/app/api/expenses/[id]/payments/route.ts": "expenses.pay",
  "src/app/api/payments/[id]/void/route.ts": "payments.void",
  "src/app/api/invoices/[id]/issue/route.ts": "invoices.issue",
  "src/app/api/invoices/[id]/cancel/route.ts": "invoices.cancel",
  "src/app/api/current-accounts/route.ts": "current_accounts.adjust",
  "src/app/api/catalog/items/[id]/stock/route.ts": "inventory.adjust",
  "src/app/api/stock/items/[id]/adjust/route.ts": "inventory.adjust",
  "src/app/api/operations/[id]/route.ts": "operations.confirm",
  "src/app/api/delivery-notes/[id]/confirm/route.ts": "delivery_notes.confirm",
  "src/app/api/delivery-notes/[id]/void/route.ts": "delivery_notes.void",
  "src/app/api/returns/action/route.ts": "returns.manage",
  "src/app/api/rbac/roles/[id]/route.ts": "ROLES_MANAGE",
  "src/app/api/company/members/[id]/roles/route.ts": "ROLES_MANAGE",
};
for (const [file, marker] of Object.entries(sensitiveExpectations)) {
  const source = read(file);
  if (!source.includes(marker)) fail(`Endpoint sensible sin guard esperado: ${file} -> ${marker}`);
}
ok("Los endpoints sensibles críticos están mapeados a permisos específicos.");

// Detect mutation route handlers that have no recognizable security boundary.
const apiRoot = path.join(root, "src/app/api");
const routeFiles = [];
function walkAbsolute(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkAbsolute(full);
    else if (/route\.(ts|tsx)$/.test(entry.name)) routeFiles.push(full);
  }
}
walkAbsolute(apiRoot);

const explicitExceptions = [
  "/api/auth/",
  "/api/platform/",
  "/api/company/invitations/accept/",
  "/api/company/invitations/preview/",
  "/api/tenant/active/",
  "/api/tenant/capabilities/",
  "/api/onboarding/company/",
  "/api/employees/[id]/documents/documents/",
];
const securityMarkers = [
  "assertCronAuthorization(", "getActiveCompany(", "getActiveTenant(", "getTenantContext(", "getClientsProviderRuntime(", "requirePermission(", "requirePlatformAdmin", "getImportPermission(", "getCurrentSession(",
];
const unguarded = [];
for (const file of routeFiles) {
  const source = fs.readFileSync(file, "utf8");
  if (!/export\s+async\s+function\s+(POST|PUT|PATCH|DELETE)\b/.test(source)) continue;
  const relativeApi = file.slice(apiRoot.length).split(path.sep).join("/").replace(/\/route\.(ts|tsx)$/, "/");
  const route = `/api${relativeApi}`;
  if (explicitExceptions.some((prefix) => route.startsWith(prefix))) continue;
  if (!securityMarkers.some((marker) => source.includes(marker))) unguarded.push(route);
}
if (unguarded.length) fail(`Mutaciones sin frontera de seguridad reconocible: ${unguarded.join(", ")}`);
ok("Todas las mutaciones API poseen un límite de seguridad reconocido o una excepción explícita.");

if (!fs.existsSync(path.join(root, "docs/RBAC_COMPLETENESS_MATRIX.md"))) fail("Falta la matriz RBAC documentada.");
ok("Existe matriz Module x Action x Permission x Endpoint/UI.");

console.log("\nRBAC completeness looks consistent.\n");
