/** Low-rate benchmark for public GET endpoints; no cookies, credentials, or API writes. */
const baseArg = process.argv[2] || "http://localhost:3000";
const countArg = Number(process.argv[3] ?? 10);
const count = Number.isSafeInteger(countArg) && countArg >= 3 && countArg <= 40 ? countArg : 10;
let base;
try { base = new URL(baseArg); } catch { throw new Error("Pass an absolute http(s) base URL"); }
if (!['http:', 'https:'].includes(base.protocol) || base.username || base.password || base.search || base.hash || base.pathname !== '/') {
  throw new Error('Use a bare http(s) origin URL, without userinfo or query');
}
const paths = ['/api/health', '/login'];
function percentile(values,p) {const a=[...values].sort((x,y)=>x-y);return Math.round(a[Math.ceil(a.length*p)-1]);}
for (const path of paths) {
 const samples=[];let errors=0;
 for(let i=0;i<count+1;i++) {
  const start=performance.now();
  try {
   const response=await fetch(new URL(path,base),{redirect:'manual', cache:'no-store', signal:AbortSignal.timeout(20000),headers:{'cache-control':'no-cache'}});
   const ttfb=performance.now()-start;
   await response.arrayBuffer();
   const total=performance.now()-start;
   if (i!==0) {samples.push({ttfb,total});if(response.status>=400)errors++;}
  } catch {if(i!==0)errors++;}
  // Avoid load testing the public demo accidentally.
  await new Promise(resolve=>setTimeout(resolve,350));
 }
 const total=samples.map(s=>s.total),ttfb=samples.map(s=>s.ttfb);
 console.log(`${path}: samples=${samples.length} failures=${errors} total_p50=${total.length?percentile(total,.5):'-'}ms total_p95=${total.length?percentile(total,.95):'-'}ms ttfb_p50=${ttfb.length?percentile(ttfb,.5):'-'}ms`);
}
console.log('Read-only, sequential benchmark; first warmup request excluded. Compare the same count and conditions on both hosts.');
