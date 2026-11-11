import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { PrismaClient } from "../generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined");
}

function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

// Each Node worker owns one bounded pool. Do not create pools per request.
const pool = new Pool({
  connectionString: databaseUrl,
  max: positiveInteger(process.env.YACARE_DB_POOL_MAX, 5),
  idleTimeoutMillis: positiveInteger(process.env.YACARE_DB_POOL_IDLE_MS, 30_000),
  connectionTimeoutMillis: positiveInteger(process.env.YACARE_DB_CONNECT_TIMEOUT_MS, 10_000),
});

// Opt-in, aggregated diagnostics only. Never log URLs, SQL, parameters,
// tenant IDs or user IDs. A timer does not keep the Node process alive.
if (process.env.YACARE_INFRA_LOGS === "1") {
  let connects = 0;
  let acquires = 0;
  let poolErrors = 0;
  let lastCpu = process.cpuUsage();
  let lastUptime = process.uptime();
  pool.on("connect", () => { connects += 1; });
  pool.on("acquire", () => { acquires += 1; });
  pool.on("error", () => { poolErrors += 1; });
  const interval = setInterval(() => {
    const cpu = process.cpuUsage();
    const uptime = process.uptime();
    const elapsed = Math.max(0.001, uptime - lastUptime);
    const cpuMs = (cpu.user - lastCpu.user + cpu.system - lastCpu.system) / 1_000;
    const memory = process.memoryUsage();
    console.info(
      `[INFRA] uptime_s=${Math.round(uptime)}` +
      ` cpu_pct_one_core=${(cpuMs / (elapsed * 10)).toFixed(1)}` +
      ` rss_mb=${Math.round(memory.rss / 1048576)}` +
      ` heap_mb=${Math.round(memory.heapUsed / 1048576)}` +
      ` pool_total=${pool.totalCount}` +
      ` pool_idle=${pool.idleCount}` +
      ` pool_waiting=${pool.waitingCount}` +
      ` pool_connects=${connects}` +
      ` pool_acquires=${acquires}` +
      ` pool_errors=${poolErrors}`,
    );
    lastCpu = cpu;
    lastUptime = uptime;
  }, positiveInteger(process.env.YACARE_INFRA_LOG_INTERVAL_MS, 30_000));
  interval.unref();
}

const adapter = new PrismaPg(pool);
export const prisma = new PrismaClient({ adapter });
