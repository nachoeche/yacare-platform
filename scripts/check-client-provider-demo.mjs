import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (file) => fs.existsSync(path.join(root, file));
const ok = (message) => console.log(`OK: ${message}`);

console.log("\nYacare client provider demo check\n");

const required = [
  "src/modules/clients/providers/demo/provider.tsx",
  "src/modules/clients/providers/registry.ts",
  "src/modules/providers/manifest.ts",
  "src/modules/capabilities/catalog.ts",
  "src/components/clients/clients-page-client.tsx",
];
for (const file of required) if (!exists(file)) throw new Error(`Falta ${file}.`);
ok("Archivos de la variante demo presentes.");

const registry = read("src/modules/clients/providers/registry.ts");
if (!registry.includes("demo: async () =>")) throw new Error("El provider demo no está registrado.");
if (!registry.includes('import("@/modules/clients/providers/demo/provider")')) throw new Error("El provider demo no usa dynamic import.");
ok("Provider demo registrado mediante dynamic import.");

const manifest = read("src/modules/providers/manifest.ts");
if (!manifest.includes('["standard", "demo"]')) throw new Error("El manifest no publica demo para clients.");
ok("Manifest publica standard + demo sólo para Clients.");

const catalog = read("src/modules/capabilities/catalog.ts");
if (!catalog.includes("getRegisteredProviderKeys(provider.moduleKey)")) throw new Error("Platform Admin no deriva variantes desde el manifest.");
ok("Platform Admin puede ofrecer demo como variante válida.");

const demo = read("src/modules/clients/providers/demo/provider.tsx");
if (!demo.includes("...standardClientsProvider")) throw new Error("Demo no reutiliza el provider standard.");
if (!demo.includes('key: "demo"')) throw new Error("Demo no tiene key correcta.");
if (!demo.includes('title="Clientes - Variante Demo"')) throw new Error("Falta cambio visual de título.");
if (!demo.includes('primaryColumnLabel="Cliente / Razón social"')) throw new Error("Falta cambio visual de columna.");
ok("Demo reutiliza standard y sólo personaliza renderPage.");

console.log("\nClient provider demo looks consistent.");
