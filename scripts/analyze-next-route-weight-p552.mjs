import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const root = process.cwd();
const next = path.join(root, ".next");
const dir = path.join(next, "static", "chunks");
if (!fs.existsSync(dir)) { console.error("Build faltante: ejecutá npm run build."); process.exit(1); }
const walk = (folder) => fs.readdirSync(folder,{withFileTypes:true}).flatMap(e => {
 const p=path.join(folder,e.name); return e.isDirectory()?walk(p):e.name.endsWith('.js')?[p]:[];
});
const chunks = walk(dir).map(file=>({ file, name:path.relative(next,file).replaceAll(path.sep,'/'), raw:fs.statSync(file).size, gzip:zlib.gzipSync(fs.readFileSync(file),{level:6}).length })).sort((a,b)=>b.gzip-a.gzip);
const readJson = f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;
const app = readJson(path.join(next,'app-build-manifest.json'))?.pages ?? {};
const legacy = readJson(path.join(next,'build-manifest.json'))?.pages ?? {};
const refs=new Map();
for(const [route, files] of Object.entries({...legacy,...app})) for(const name of files) {
 const normalized=String(name).replace(/^\//,'');
 const arr=refs.get(normalized)??[]; arr.push(route);refs.set(normalized,arr);
}
console.log(`Auditoría de Next.js: ${chunks.length} chunks; números gzip, no equivalentes a transferencia de una pantalla.`);
console.log('Chunks más pesados y rutas que los manifiestos mencionan:');
for(const chunk of chunks.slice(0,12)) {
 const routes=refs.get(chunk.name)??[];
 console.log(`${(chunk.gzip/1024).toFixed(1)} KiB gzip | ${(chunk.raw/1024).toFixed(1)} KiB raw | ${chunk.name} | referencias=${routes.length}`);
 if(routes.length) console.log('  '+routes.slice(0,12).join(', ')+(routes.length>12?' ...':''));
 const map=chunk.file+'.map';
 if(fs.existsSync(map)) {
  try { const sources=JSON.parse(fs.readFileSync(map,'utf8')).sources??[];
   const packages=[...new Set(sources.map(x=>String(x).match(/node_modules\/(?:\.pnpm\/[^/]+\/node_modules\/)?((?:@[^/]+\/)?[^/]+)/)?.[1]).filter(Boolean))];
   console.log('  paquetes identificados por sourcemap:',packages.slice(0,30).join(', ')||'(ninguno)');
  }catch{ console.log('  sourcemap no legible'); }
 } else console.log('  sin sourcemap: NO se puede atribuir el peso a una dependencia concreta');
}
console.log('\nEstimación de entradas según manifiestos (no constituye presupuesto inicial ni waterfall):');
for(const route of ['/dashboard/page','/dashboard/invoices/page','/dashboard/stock/page','/dashboard/operations/page','/dashboard/purchasing/page','/dashboard/clients/page']) {
 const names=[...new Set((app[route]??[]).map(String))];
 const gz=chunks.filter(c=>names.includes(c.name)).reduce((n,c)=>n+c.gzip,0);
 console.log(`${route}: ${(gz/1024).toFixed(1)} KiB gzip en ${names.length} referencias de manifest`);
}
console.log('Para conocer las dependencias reales, generar sourcemaps en análisis controlado (nunca desplegarlos públicamente) o usar un analizador de bundle. Verificar Chrome Network y Coverage; no inferir desde el nombre hash.');
