/** Read-only Neon diagnostic. Safe: no URL, user IDs, credentials or SQL values are printed. */
import { Pool } from 'pg';
const conn=process.env.DATABASE_URL;
if(!conn) throw new Error('DATABASE_URL missing. Run with: node --env-file=.env scripts/diagnose-neon-phase-a.mjs');
const url=new URL(conn);
if(!['postgresql:','postgres:'].includes(url.protocol))throw new Error('Expected PostgreSQL URL');
const pooled=url.hostname.includes('-pooler.');
const region=url.hostname.match(/\.([a-z]{2}-[a-z]+-\d)\.[a-z]+\.neon\.tech$/)?.[1]??'unknown';
console.log(`Neon connection: pooled=${pooled} region_hint=${region} sslmode=${url.searchParams.get('sslmode')??'not-set'}`);
if(!pooled)console.warn('Runtime URL appears direct. Check Pooled connection in Neon dashboard before changing Render environment.');
const pool=new Pool({connectionString:conn,max:1,connectionTimeoutMillis:10000,idleTimeoutMillis:1000});
const results=[];
try {
 for(let i=0;i<8;i++) {
  const start=performance.now();
  const client=await pool.connect();
  const connected=performance.now();
  try {await client.query('SELECT 1');} finally {client.release();}
  const finished=performance.now();
  results.push({acquire:connected-start,query:finished-connected});
 }
 const median=(vals)=>{const s=vals.sort((a,b)=>a-b);return Math.round(s[Math.floor((s.length-1)*.5)]);};
 console.log(`Connection acquire ms: first=${Math.round(results[0].acquire)} warm_p50=${median(results.slice(1).map(s=>s.acquire))}`);
 console.log(`SELECT 1 ms: warm_p50=${median(results.slice(1).map(s=>s.query))}`);
 console.log('This measures a separate diagnostic pool, not the application pool. No writes performed.');
} finally {await pool.end();}
