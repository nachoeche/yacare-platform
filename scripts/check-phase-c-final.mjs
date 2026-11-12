import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=p=>fs.readFileSync(p,'utf8');
for (const path of ['src/app/dashboard/clients/page.tsx','src/app/dashboard/operations/page.tsx','src/app/dashboard/stock/page.tsx','src/app/dashboard/purchasing/page.tsx','src/app/dashboard/invoices/page.tsx']) {
 const text=read(path);if(!path.includes('/clients/')) { assert.match(text,/ServerListSearch/,path); assert.match(text,/\.count\(/,path); } assert.match(text,/queryString\(filters\)|listSearch\(filters\)/,path);
}
for (const name of ['clients','operations','stock'])assert.match(read(`src/modules/${name}/queries.ts`),/contains: q/,name);
assert.match(read('src/modules/purchasing/service.ts'),/supplierNameSnapshot: \{ contains: q/);
assert.match(read('src/modules/invoicing/service.ts'),/clientNameSnapshot: \{ contains: q/);
assert.match(read('src/components/ui/server-pagination.tsx'),/query\?/);
assert.match(read('scripts/analyze-next-route-weight-p552.mjs'),/sourcemap/);
console.log('PASS P5.52 cierre: búsqueda SQL empresarial, conteo filtrado, paginación persistente y auditoría de bundles.');
