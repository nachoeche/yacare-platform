import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not defined");
}

// A bounded pool prevents a single worker from opening a large number of
// concurrent connections to remote PostgreSQL. Tune per deployed instance;
// PgBouncer/Neon pooling is configured in DATABASE_URL, not here.
function positiveInteger(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

const adapter = new PrismaPg({
  connectionString: databaseUrl,
  max: positiveInteger(process.env.YACARE_DB_POOL_MAX, 5),
  idleTimeoutMillis: positiveInteger(process.env.YACARE_DB_POOL_IDLE_MS, 30_000),
  connectionTimeoutMillis: positiveInteger(process.env.YACARE_DB_CONNECT_TIMEOUT_MS, 10_000),
});

export const prisma = new PrismaClient({
  adapter,
});