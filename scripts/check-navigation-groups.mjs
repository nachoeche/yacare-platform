import fs from "node:fs";
import assert from "node:assert/strict";

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const registry = read("src/components/dashboard/navigation.ts");
const renderer = read("src/components/dashboard/navigation-groups.tsx");
const desktop = read("src/components/dashboard/sidebar.tsx");
const mobile = read("src/components/dashboard/topbar.tsx");
const groupKeys = ["general", "sales", "operations", "inventory", "logistics", "purchasing", "hr", "administration", "integrations"];
for (const key of groupKeys) assert.match(registry, new RegExp(`key: "${key}"`), `Missing group ${key}`);
const routes = [...registry.matchAll(/href: "(\/dashboard[^"]*)"/g)].map((m) => m[1]);
assert.equal(routes.length, 27, "All 27 existing routes should remain registered");
assert.equal(new Set(routes).size, routes.length, "Duplicate navigation routes");
assert.equal((registry.match(/group: "(?:general|sales|operations|inventory|logistics|purchasing|hr|administration|integrations)"/g) ?? []).length, routes.length, "Every route must belong to one group");
assert.match(registry, /!item\.moduleKey \|\| allowedModules\.has\(item\.moduleKey\)/);
assert.match(registry, /allowedPermissions\.has\(item\.permission\)/);
assert.match(registry, /group\.items\.length > 0/);
assert.match(renderer, /getVisibleNavigationGroups\(permissions, enabledModules\)/);
for (const view of [desktop, mobile]) {
  assert.match(view, /<NavigationGroups/);
  assert.doesNotMatch(view, /dashboardNavigation\.filter/);
}
assert.match(renderer, /aria-expanded=/);
assert.match(renderer, /aria-current=/);
console.log("P3.37 navigation-groups structural checks: OK (27 routes, 9 groups, shared desktop/mobile renderer)");
