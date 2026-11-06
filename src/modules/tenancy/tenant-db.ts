import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

import { controlDb } from "@/lib/control-db";
import type { TenantContext } from "@/modules/companies/tenant-context";
import {
  DEFAULT_TENANT_CACHE_MAX,
  DEFAULT_TENANT_CACHE_TTL_MS,
  DEFAULT_TENANT_POOL_IDLE_TIMEOUT_MS,
  DEFAULT_TENANT_POOL_MAX,
} from "@/modules/tenancy/constants";
import { resolveTenantDatabaseSecret } from "@/modules/tenancy/secret-resolver";

type TenantDbContext = Pick<TenantContext, "companyId">;

type CachedTenantClient = {
  client: PrismaClient;
  connectionId: string;
  connectionUpdatedAt: number;
  lastUsedAt: number;
};

type TenantClientCache = Map<string, CachedTenantClient>;

const globalForTenantDb = globalThis as typeof globalThis & {
  __yacareTenantDbCache?: TenantClientCache;
};

const tenantDbCache =
  globalForTenantDb.__yacareTenantDbCache ?? new Map<string, CachedTenantClient>();

if (process.env.NODE_ENV !== "production") {
  globalForTenantDb.__yacareTenantDbCache = tenantDbCache;
}

function envInt(name: string, fallback: number) {
  const parsed = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function cacheTtlMs() {
  return envInt("TENANT_DB_CACHE_TTL_MS", DEFAULT_TENANT_CACHE_TTL_MS);
}

function cacheMax() {
  return envInt("TENANT_DB_CACHE_MAX", DEFAULT_TENANT_CACHE_MAX);
}

async function evictTenantClient(companyId: string) {
  const cached = tenantDbCache.get(companyId);
  if (!cached) return;

  tenantDbCache.delete(companyId);
  await cached.client.$disconnect().catch(() => undefined);
}

async function pruneTenantClientCache() {
  const now = Date.now();
  const ttl = cacheTtlMs();

  for (const [companyId, cached] of tenantDbCache.entries()) {
    if (now - cached.lastUsedAt > ttl) {
      await evictTenantClient(companyId);
    }
  }

  const max = cacheMax();
  if (tenantDbCache.size <= max) return;

  const oldest = [...tenantDbCache.entries()]
    .sort((a, b) => a[1].lastUsedAt - b[1].lastUsedAt)
    .slice(0, tenantDbCache.size - max);

  for (const [companyId] of oldest) {
    await evictTenantClient(companyId);
  }
}

async function getTenantConnection(companyId: string) {
  const connection = await controlDb.tenantConnection.findUnique({
    where: { companyId },
  });

  if (!connection) {
    throw new Error(
      "La empresa no tiene TenantConnection. Ejecutá la migración de database-per-tenant."
    );
  }

  if (connection.status !== "ACTIVE") {
    throw new Error(`El tenant no está disponible (${connection.status}).`);
  }

  if (connection.migrationStatus === "FAILED") {
    throw new Error("El tenant tiene una migración fallida y fue bloqueado preventivamente.");
  }

  return connection;
}

/**
 * Resolve the database used by a tenant without exposing connection strings to
 * business modules.
 *
 * Phase 1: SHARED_DATABASE returns the existing Prisma client.
 * Phase 2+: DEDICATED_DATABASE resolves a secret reference and reuses a cached
 * Prisma client with its own PostgreSQL pool.
 */
export async function getTenantDb(context: TenantDbContext): Promise<PrismaClient> {
  const connection = await getTenantConnection(context.companyId);

  if (connection.mode === "SHARED_DATABASE") {
    return controlDb;
  }

  if (!connection.secretRef) {
    throw new Error("Tenant dedicado sin secretRef configurado.");
  }

  await pruneTenantClientCache();

  const connectionUpdatedAt = connection.updatedAt.getTime();
  const cached = tenantDbCache.get(context.companyId);

  if (
    cached &&
    cached.connectionId === connection.id &&
    cached.connectionUpdatedAt === connectionUpdatedAt
  ) {
    cached.lastUsedAt = Date.now();
    return cached.client;
  }

  if (cached) {
    await evictTenantClient(context.companyId);
  }

  const connectionString = resolveTenantDatabaseSecret(connection.secretRef);
  const adapter = new PrismaPg({
    connectionString,
    max: envInt("TENANT_DB_POOL_MAX", DEFAULT_TENANT_POOL_MAX),
    idleTimeoutMillis: envInt(
      "TENANT_DB_POOL_IDLE_TIMEOUT_MS",
      DEFAULT_TENANT_POOL_IDLE_TIMEOUT_MS
    ),
  });

  const client = new PrismaClient({ adapter });

  tenantDbCache.set(context.companyId, {
    client,
    connectionId: connection.id,
    connectionUpdatedAt,
    lastUsedAt: Date.now(),
  });

  return client;
}

export async function invalidateTenantDb(companyId: string) {
  await evictTenantClient(companyId);
}

export async function getTenantDbInfo(context: TenantDbContext) {
  const connection = await getTenantConnection(context.companyId);

  return {
    connectionId: connection.id,
    companyId: connection.companyId,
    mode: connection.mode,
    status: connection.status,
    provider: connection.provider,
    databaseName: connection.databaseName,
    schemaVersion: connection.schemaVersion,
    migrationStatus: connection.migrationStatus,
    lastHealthCheckAt: connection.lastHealthCheckAt,
    lastHealthCheckOk: connection.lastHealthCheckOk,
  };
}
