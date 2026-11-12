import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8");
const dashboard = read("src/app/dashboard/page.tsx");
const client = read("src/components/dashboard/custom-dashboard.tsx");
assert.match(dashboard, /<Suspense key=\{placement\.id\}/, "Each widget must have independent streaming boundary");
assert.match(dashboard, /allowed\.has\(item\.id\)/, "Server must filter widget allowlist");
assert.match(dashboard, /dashboard\.read/, "Dashboard authorization required");
assert.match(client, /renderedWidgets/, "Client personalization must accept streamed widget slots");
assert.match(read("src/modules/profitability/service.ts"), /Promise\.all\(\[baseCurrencyPromise, operationsPromise\]\)/);
assert.doesNotMatch(read("src/modules/expenses/service.ts").split("export async function expenseOptions")[1].split("export async function listExpenseCategories")[0], /prisma\.expenseCategory\.findMany/);
for (const name of ["invoices", "expenses", "currencies", "profitability"]) {
  assert.match(read(`src/app/dashboard/${name}/page.tsx`), /timeServerStep/, `${name} missing step timing`);
}
for (const path of ["src/app/api/returns/route.ts", "src/app/api/exchange-rates/automation/route.ts"]) assert.match(read(path), /timeServerStep/);
console.log("PASS P5.51: independent authorized dashboard streaming, reduced duplicate lookups, parallel profitability preparation and focused timing.");
