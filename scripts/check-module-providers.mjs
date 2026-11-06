import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (file) => fs.existsSync(path.join(root, file));
const ok = (message) => console.log(`OK: ${message}`);

console.log("\nYacare module provider architecture check\n");

for (const file of [
  "src/modules/providers/registry.ts",
  "src/modules/providers/catalog.ts",
  "src/modules/clients/providers/types.ts",
  "src/modules/clients/providers/registry.ts",
  "src/modules/clients/providers/runtime.ts",
  "src/modules/clients/providers/standard/provider.tsx",
  "src/modules/clients/providers/custom-template/provider.tsx",
]) {
  if (!exists(file)) throw new Error(`Falta ${file}.`);
}
ok("Existe registry reusable y Clientes posee contrato, registry, runtime, provider standard y template custom.");

const catalog = read("src/modules/capabilities/catalog.ts");
const providerCatalog = read("src/modules/providers/catalog.ts");

// P3.33 global providers: provider slots are generated from MODULE_DEFINITIONS.
// Keep compatibility with the earlier literal clients.provider catalog while
// validating the new dynamic architecture structurally.
const hasLiteralClientsProvider = catalog.includes('slotKey: "clients.provider"');
const hasGeneratedProviderSlots =
  catalog.includes("PROVIDER_VARIANT_DEFINITIONS") &&
  catalog.includes("MODULE_PROVIDER_DEFINITIONS") &&
  providerCatalog.includes("MODULE_DEFINITIONS.map") &&
  providerCatalog.includes('slotKey: `${module.key}.provider`');

if (!hasLiteralClientsProvider && !hasGeneratedProviderSlots) {
  throw new Error("Falta integración de clients.provider en el catálogo de variantes/providers.");
}

const hasSafeDefault =
  catalog.includes('defaultVariant: "standard"') ||
  (catalog.includes("defaultVariant: provider.defaultProvider") &&
    providerCatalog.includes('defaultProvider: "standard"'));

if (!hasSafeDefault) {
  throw new Error("clients.provider no tiene default seguro standard.");
}
ok("clients.provider está integrado al catálogo de providers con default seguro standard.");

const genericRegistry = read("src/modules/providers/registry.ts");
if (!genericRegistry.includes("createModuleProviderRegistry")) throw new Error("Falta registry reusable de providers.");
if (!genericRegistry.includes("provider.key !== providerKey")) throw new Error("Registry reusable no valida consistencia de keys.");

const registry = read("src/modules/clients/providers/registry.ts");
if (!registry.includes("createModuleProviderRegistry")) throw new Error("Clientes no reutiliza el registry central.");
if (!registry.includes('standard: async () =>')) throw new Error("Provider standard no usa loader dinámico.");
if (!registry.includes('import("@/modules/clients/providers/standard/provider")')) throw new Error("Falta dynamic import del provider standard.");
if (!registry.includes("getResolvedVariant")) throw new Error("El registry no resuelve provider mediante ModuleVariant.");
if (registry.includes("company.slug ===") || registry.includes("companyId ===")) throw new Error("El registry contiene branching hardcodeado por cliente.");
ok("Registry selecciona providers dinámicamente sin branching por empresa.");

const runtime = read("src/modules/clients/providers/runtime.ts");
if (!runtime.includes('getActiveTenant(permission, MODULE_KEYS.CLIENTS)')) throw new Error("El provider puede ejecutarse sin entitlement/RBAC central.");
if (!runtime.includes("getClientsProvider(active.tenant)")) throw new Error("Runtime no resuelve el provider del tenant.");
ok("RBAC y entitlement se resuelven antes de delegar al provider.");

const collectionRoute = read("src/app/api/clients/route.ts");
const itemRoute = read("src/app/api/clients/[id]/route.ts");
const page = read("src/app/dashboard/clients/page.tsx");
if (!collectionRoute.includes("provider.collectionGet") || !collectionRoute.includes("provider.collectionPost")) throw new Error("API collection de Clientes no delega al provider.");
if (!itemRoute.includes("provider.itemGet") || !itemRoute.includes("provider.itemPut") || !itemRoute.includes("provider.itemPatch") || !itemRoute.includes("provider.itemDelete")) throw new Error("API item de Clientes no delega al provider.");
if (!page.includes("provider.renderPage")) throw new Error("La UI de Clientes no delega al provider.");
ok("UI y APIs de Clientes delegan en la implementación seleccionada.");

const standard = read("src/modules/clients/providers/standard/provider.tsx");
for (const operation of ["renderPage", "collectionGet", "collectionPost", "itemGet", "itemPut", "itemPatch", "itemDelete"]) {
  if (!standard.includes(operation)) throw new Error(`Provider standard incompleto: falta ${operation}.`);
}
ok("Provider standard conserva el contrato funcional completo de Clientes.");

const template = read("src/modules/clients/providers/custom-template/provider.tsx");
if (!template.includes("standardClientsProvider")) throw new Error("Template custom no ofrece fallback explícito al provider standard.");
if (!template.includes('key: "replace_with_provider_key"')) throw new Error("Template custom no obliga a definir una key propia.");
ok("Existe template para implementar providers específicos sin copiar el core completo.");

console.log("\nModule provider architecture looks consistent.");
