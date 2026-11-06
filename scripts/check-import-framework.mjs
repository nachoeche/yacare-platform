import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const checks = [];
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
  checks.push(message);
};

const types = read("src/modules/imports/types.ts");
const registry = read("src/modules/imports/registry.ts");
const server = read("src/modules/imports/server.ts");
const spreadsheet = read("src/modules/imports/spreadsheet.ts");
const catalogParser = read("src/modules/catalog/parse-import-file.ts");
const resourceParser = read("src/modules/resources/parse-import-file.ts");
const catalogUi = read("src/components/catalog/import-catalog-page.tsx");
const resourceUi = read("src/components/resources/import-resources-page.tsx");

for (const stage of ["UPLOAD", "PARSE", "VALIDATE", "PREVIEW", "CONFIRM", "PROCESS", "RESULT"]) {
  assert(types.includes(`\"${stage}\"`), `Pipeline stage ${stage} exists`);
}
for (const type of ["CATALOG", "RESOURCES", "CLIENTS", "SUPPLIERS", "EMPLOYEES", "STOCK", "PRICING"]) {
  assert(types.includes(`\"${type}\"`), `Import type ${type} is registered`);
}
assert(registry.includes('type: "CATALOG"') && registry.includes('enabled: true'), "Catalog adapter is enabled");
assert(registry.includes('type: "RESOURCES"') && registry.includes('enabled: true'), "Resources adapter is enabled");
assert(registry.includes('type: "CLIENTS"') && registry.includes('enabled: false'), "Future adapters stay disabled until implemented");
assert(server.includes("previewImport") && server.includes("processImport"), "Shared server pipeline exists");
assert(spreadsheet.includes("readImportSheet") && spreadsheet.includes("normalizeImportNumber"), "Shared spreadsheet parser utilities exist");
assert(catalogParser.includes('@/modules/imports/spreadsheet'), "Catalog parser uses shared spreadsheet utilities");
assert(resourceParser.includes('@/modules/imports/spreadsheet'), "Resources parser uses shared spreadsheet utilities");
assert(catalogUi.includes('/api/imports/catalog/preview') && catalogUi.includes('/api/imports/catalog/confirm'), "Catalog UI uses generic import endpoints");
assert(resourceUi.includes('/api/imports/resources/preview') && resourceUi.includes('/api/imports/resources/confirm'), "Resources UI uses generic import endpoints");
assert(fs.existsSync(path.join(root, "src/app/api/imports/[type]/preview/route.ts")), "Generic preview endpoint exists");
assert(fs.existsSync(path.join(root, "src/app/api/imports/[type]/confirm/route.ts")), "Generic confirm endpoint exists");

console.log(`Import framework check OK (${checks.length} assertions).`);
