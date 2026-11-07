import fs from "node:fs";
import assert from "node:assert/strict";

const read = (name) => fs.readFileSync(name, "utf8");
const pkg = JSON.parse(read("package.json"));
const source = read("src/modules/imports/spreadsheet.ts");
const exportSource = read("src/modules/reporting/export.ts");
const route = read("src/app/api/reports/[group]/export/route.tsx");
const config = read("next.config.ts");

assert.ok(pkg.dependencies?.exceljs, "Instalar exceljs antes de ejecutar este check");
assert.equal(pkg.dependencies?.xlsx, undefined, "Eliminar la dependencia vulnerable xlsx");
assert.ok(source.includes('from "exceljs"'));
assert.ok(source.includes("MAX_IMPORT_BYTES") && source.includes("MAX_ROWS"));
assert.ok(source.includes('extension === "csv"'));
assert.ok(exportSource.includes("await workbook.xlsx.writeBuffer()"));
assert.ok(route.includes("await toXlsx(sheets)"));
for (const header of ["Content-Security-Policy", "X-Content-Type-Options", "Referrer-Policy", "X-Frame-Options"]) {
  assert.ok(config.includes(header), `${header} ausente`);
}
assert.ok(config.includes("poweredByHeader: false"));
console.log("OK: spreadsheet and HTTP security structural checks passed");
