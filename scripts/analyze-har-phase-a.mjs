/** Offline aggregate HAR analysis. Intentionally never prints query strings, cookies, tokens or full hostnames. */
import { readFileSync } from 'node:fs';
const input=process.argv[2];
if(!input) throw new Error('Usage: node scripts/analyze-har-phase-a.mjs path/to/sanitized.har');
const entries=JSON.parse(readFileSync(input,'utf8'))?.log?.entries;
if(!Array.isArray(entries)) throw new Error('Invalid HAR: missing log.entries');
const grouped=new Map();let unexpected=0,prefetch=0,rsc=0,api=0;
const pct=(a,p)=>{if(!a.length)return '-';const b=[...a].sort((x,y)=>x-y);return Math.round(b[Math.ceil(b.length*p)-1]);};
for(const e of entries) {
 let url;try{url=new URL(e?.request?.url);}catch{continue;}
 const route=url.pathname; // URL query parameters intentionally discarded.
 if(!route.startsWith('/dashboard') && !route.startsWith('/api/') && route!=='/login')continue;
 const ms=Number(e.time);if(!Number.isFinite(ms)||ms<0)continue;
 const isRsc=url.searchParams.has('_rsc');
 const kind=isRsc?'RSC':route.startsWith('/api/')?'API':'Document';
 if(kind==='RSC')rsc++;if(kind==='API')api++;
 const headers=e.request?.headers??[];
 const isPrefetch=headers.some(h=>['next-router-prefetch','purpose','sec-purpose'].includes(String(h.name).toLowerCase()) && /prefetch|^1$/i.test(String(h.value)));
 if(isPrefetch)prefetch++;
 const status=Number(e.response?.status??0);if(status>=400||status===0)unexpected++;
 const wait=Number(e.timings?.wait);
 const key=`${kind} ${route.replace(/\/[0-9a-f]{8}-[0-9a-f-]{27,}/gi,'/:id')}`;
 let row=grouped.get(key);if(!row){row={times:[],waits:[],prefetch:0,failures:0};grouped.set(key,row);}
 row.times.push(ms);if(wait>=0)row.waits.push(wait);if(isPrefetch)row.prefetch++;if(status>=400||status===0)row.failures++;
}
const rows=[...grouped].map(([route,v])=>({route,n:v.times.length,p50:pct(v.times,.5),p95:pct(v.times,.95),wait_p50:pct(v.waits,.5),prefetch:v.prefetch,failures:v.failures})).sort((a,b)=>Number(b.p95)-Number(a.p95));
console.log(`Requests=${entries.length} RSC=${rsc} API=${api} prefetch=${prefetch} unexpected_http=${unexpected}`);
console.table(rows.slice(0,25));
console.log('HAR timings alone cannot identify slow SQL, server CPU or Render region. Do not upload unsanitized HAR files.');
