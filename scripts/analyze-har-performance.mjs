/** Offline, privacy-conscious HTTP timing summary. Prints paths, never credentials, bodies or headers. */
import fs from 'node:fs';
import path from 'node:path';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/analyze-har-performance.mjs <sanitized.har>');
  process.exit(1);
}
const entries = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8')).log?.entries;
if (!Array.isArray(entries)) throw new Error('Invalid HAR: log.entries missing');
const durations = [];
const rscRoutes = new Map();
const apiRoutes = new Map();
let prefetchCount = 0;
for (const entry of entries) {
  const url = new URL(entry.request?.url ?? 'http://invalid.local');
  if (!url.pathname.startsWith('/dashboard') && !url.pathname.startsWith('/api/')) continue;
  const ms = Number(entry.time);
  if (!Number.isFinite(ms) || ms < 0) continue;
  const isRsc = url.searchParams.has('_rsc');
  const headers = entry.request?.headers ?? [];
  const isPrefetch = headers.some(({name, value}) =>
    ['next-router-prefetch', 'purpose', 'sec-purpose'].includes(String(name).toLowerCase()) &&
    /1|prefetch/i.test(String(value)));
  if (isPrefetch) prefetchCount++;
  const destination = isRsc ? rscRoutes : apiRoutes;
  if (isRsc || url.pathname.startsWith('/api/')) {
    const measurements = destination.get(url.pathname) ?? [];
    measurements.push(ms);
    destination.set(url.pathname, measurements);
  }
  durations.push(ms);
}
const percentile = (values, p) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a,b)=>a-b);
  return Math.round(sorted[Math.ceil(p*sorted.length)-1]);
};
console.log(`Requests (dashboard and API): ${durations.length}; RSC: ${[...rscRoutes.values()].reduce((s,x)=>s+x.length,0)}; prefetch hints: ${prefetchCount}`);
console.log(`p50=${percentile(durations,.50) ?? '-'}ms p95=${percentile(durations,.95) ?? '-'}ms`);
for (const [label, collection] of [['RSC routes',rscRoutes],['API routes',apiRoutes]]) {
  console.log(`\n${label} (slowest maximum first)`);
  const rows = [...collection].map(([route,ms])=>({route, count:ms.length, p50:percentile(ms,.5), p95:percentile(ms,.95), max:Math.round(Math.max(...ms))}));
  rows.sort((a,b)=>b.max-a.max);
  console.table(rows.slice(0,15));
}
