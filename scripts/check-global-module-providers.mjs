import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (file) => fs.existsSync(path.join(root, file));
const ok = (message) => console.log(`OK: ${message}`);

console.log("\nYacare global module provider foundation check\n");

for (const file of [
  "src/modules/providers/catalog.ts",
  "src/modules/providers/manifest.ts",
  "src/modules/providers/runtime.ts",
  "src/modules/providers/registry.ts",
  "src/modules/capabilities/catalog.ts",
]) {
  if (!exists(file)) throw new Error(`Falta ${file}.`);
}
ok("Existe la foundation global de providers.");

const entitlements = read("src/modules/entitlements/catalog.ts");
const moduleKeys = [...entitlements.matchAll(/^\s{2}([A-Z_]+):\s+"([a-z_]+)",$/gm)].map((m) => m[2]);
if (moduleKeys.length !== 25) {
  throw new Error(`Se esperaban 25 módulos estables y se encontraron ${moduleKeys.length}.`);
}
ok("Catálogo estable contiene 25 módulos.");

const providerCatalog = read("src/modules/providers/catalog.ts");
if (!providerCatalog.includes("MODULE_DEFINITIONS.map")) {
  throw new Error("Los provider slots no se derivan del catálogo estable.");
}
if (!providerCatalog.includes('slotKey: `${module.key}.provider`')) {
  throw new Error("El catálogo no genera <module>.provider de forma uniforme.");
}
if (!providerCatalog.includes('defaultProvider: "standard"')) {
  throw new Error("Falta default seguro standard.");
}
ok("Todos los módulos derivan un slot <module>.provider con default standard.");

const capabilities = read("src/modules/capabilities/catalog.ts");
if (!capabilities.includes("...PROVIDER_VARIANT_DEFINITIONS")) {
  throw new Error("Los provider slots globales no están expuestos como ModuleVariant.");
}
if (!capabilities.includes('key: "standard"')) {
  throw new Error("El catálogo de capabilities no publica el provider standard.");
}
ok("Platform Admin puede consumir los provider slots desde el catálogo de variantes.");

const runtime = read("src/modules/providers/runtime.ts");
if (!runtime.includes("getResolvedVariant")) {
  throw new Error("La resolución global no utiliza el resolver central de capabilities.");
}
if (!runtime.includes("getModuleProviderSlotKey")) {
  throw new Error("La resolución global no deriva el slot por moduleKey.");
}
ok("La selección de provider por tenant utiliza el resolver central.");

const registry = read("src/modules/providers/registry.ts");
if (!registry.includes("createModuleProviderRegistry")) {
  throw new Error("Falta registry reusable con dynamic loaders.");
}
if (!registry.includes("provider.key !== providerKey")) {
  throw new Error("El registry reusable no valida consistencia de provider key.");
}
ok("Los módulos pueden registrar providers intercambiables mediante el mismo registry.");

const combined = providerCatalog + capabilities + runtime + registry;
for (const forbidden of ["company.slug ===", "companyId ===", "src/company-"]) {
  if (combined.includes(forbidden)) throw new Error(`Se detectó branching específico por cliente: ${forbidden}`);
}
ok("La foundation global no contiene forks hardcodeados por empresa.");

if (!exists("src/modules/clients/providers/registry.ts")) {
  console.log("INFO: Clientes todavía no está presente en este árbol; aplicá primero el ZIP de providers de Clientes.");
} else {
  const clients = read("src/modules/clients/providers/registry.ts");
  if (!clients.includes("createModuleProviderRegistry")) {
    throw new Error("Clientes no reutiliza el registry global.");
  }
  ok("Clientes continúa funcionando como módulo de referencia integrado.");
}

console.log("\nGlobal module provider foundation looks consistent.");
