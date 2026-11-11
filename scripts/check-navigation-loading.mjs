import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
const base = process.cwd();
const read = (p) => fs.readFileSync(path.join(base,p),"utf8");
const dash = path.join(base,"src/app/dashboard");
function pages(dir) { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(d=>d.isDirectory()?pages(path.join(dir,d.name)):d.name==="page.tsx"?[path.join(dir,d.name)]:[]); }
const routes = pages(dash);
assert.ok(routes.length>=30,`Expected >=30 dashboard routes; found ${routes.length}`);
for (const page of routes) {
  const loading = path.join(path.dirname(page),"loading.tsx");
  assert.ok(fs.existsSync(loading),`Missing loading.tsx for ${page}`);
  assert.match(fs.readFileSync(loading,"utf8"),/PageLoading/);
}
assert.match(read("src/components/ui/page-loading.tsx"),/role="status"/);
assert.match(read("src/components/ui/page-loading.tsx"),/aria-busy="true"/);
assert.match(read("src/components/dashboard/navigation-groups.tsx"),/NavigationLinkStatus/);
assert.match(read("src/components/dashboard/navigation-link-status.tsx"),/useLinkStatus/);
assert.match(read("src/app/dashboard/page.tsx"),/Suspense/);
assert.match(read("src/app/dashboard/page.tsx"),/if \(!tenant.permissions.includes\("dashboard.read"\)\) redirect/);
assert.ok(!read("src/components/ui/page-loading.tsx").includes("fetch("));
console.log(`PASS P5.49: ${routes.length} dashboard routes have skeleton fallbacks, per-link pending state, guarded dashboard streaming.`);
