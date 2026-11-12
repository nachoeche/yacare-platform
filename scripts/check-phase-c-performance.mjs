import assert from "node:assert/strict";
import fs from "node:fs";
const read = file => fs.readFileSync(file, "utf8");
const pages = ["clients", "operations", "stock", "purchasing", "invoices"];
for (const name of pages) {
  const page = read(`src/app/dashboard/${name}/page.tsx`);
  assert.match(page, /parsePage\((?:await searchParams|filters)\)/, `${name} missing bounded page`);
  assert.match(name === "clients" ? read("src/modules/clients/providers/standard/provider.tsx") : page, /ServerPagination/, `${name} missing page navigation`);
}
for (const file of ["src/modules/clients/queries.ts", "src/modules/operations/queries.ts", "src/modules/stock/queries.ts", "src/modules/purchasing/service.ts", "src/modules/invoicing/service.ts"]) {
  assert.match(read(file), /pageQuery\(page\)/, `${file}: DB pagination missing`);
}
const pagination = read("src/lib/server-pagination.ts");
assert.match(pagination,/PAGE_SIZE = 50/);
assert.match(pagination,/MAX_PAGE = 1000/);
assert.match(read("src/app/dashboard/layout.tsx"), /CrokyLauncher/);
assert.match(read("src/components/croky/croky-launcher.tsx"), /dynamic\(/);
assert.match(read("src/modules/catalog/queries.ts"), /cache\(async \(companyId: string\)/);
assert.ok(fs.existsSync("prisma/migrations/20261112120000_p552_pagination_indexes/migration.sql"));
assert.ok(fs.existsSync("scripts/analyze-next-bundles-p552.mjs"));
console.log("PASS P5.52: five DB-paged listings, lazy Croky, request-local reference cache, indexes, bundle audit.");
