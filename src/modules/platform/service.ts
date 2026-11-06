import type { Prisma } from "@/generated/prisma/client";
import { controlDb } from "@/lib/control-db";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLog } from "@/modules/audit/service";
import { getTenantDb, invalidateTenantDb } from "@/modules/tenancy/tenant-db";
import { getModuleDefinition, isModuleKey } from "@/modules/entitlements/catalog";

export async function listPlatformCompanies() {
  return controlDb.company.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      tenantConnection: true,
      subscription: true,
      modules: { orderBy: { key: "asc" } },
      users: {
        where: { role: "OWNER", status: "ACTIVE" },
        include: { user: { select: { id: true, name: true, email: true } } },
      },
      _count: { select: { users: true } },
    },
  });
}

export async function getPlatformCompany(companyId: string) {
  return controlDb.company.findUnique({
    where: { id: companyId },
    include: {
      tenantConnection: true,
      subscription: true,
      modules: { orderBy: { key: "asc" } },
      users: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function createPlatformCompany(input: {
  requestKey: string;
  actorUserId: string;
  companyName: string;
  ownerEmail: string;
  planKey?: string;
  modules?: string[];
}) {
  const { provisionCompany } = await import("@/modules/provisioning/service");
  return provisionCompany(input);
}

export async function setPlatformTenantStatus(input: {
  actorUserId: string;
  companyId: string;
  status: "ACTIVE" | "SUSPENDED";
}) {
  const current = await controlDb.tenantConnection.findUnique({ where: { companyId: input.companyId } });
  if (!current) throw new Error("La empresa no posee TenantConnection.");
  if (input.status === "ACTIVE" && current.migrationStatus !== "CURRENT") {
    throw new Error("No se puede reactivar un tenant con migraciones pendientes o fallidas.");
  }

  const updated = await controlDb.$transaction(async (tx) => {
    const connection = await tx.tenantConnection.update({
      where: { companyId: input.companyId },
      data: { status: input.status },
    });
    await recordAuditLog({
      db: tx,
      companyId: input.companyId,
      userId: input.actorUserId,
      action: input.status === "ACTIVE" ? AUDIT_ACTIONS.PLATFORM_TENANT_REACTIVATE : AUDIT_ACTIONS.PLATFORM_TENANT_SUSPEND,
      entityType: "TenantConnection",
      entityId: connection.id,
      before: { status: current.status },
      after: { status: connection.status },
    });
    return connection;
  });

  await invalidateTenantDb(input.companyId);
  return updated;
}

export async function setPlatformCompanyModule(input: {
  actorUserId: string;
  companyId: string;
  key: string;
  enabled: boolean;
  config?: Prisma.InputJsonValue;
  configVersion?: number;
}) {
  const key = input.key.trim().toLowerCase();
  if (!key) throw new Error("La clave del módulo es obligatoria.");
  if (!isModuleKey(key)) throw new Error("La clave del módulo no pertenece al catálogo estable de Yacaré.");
  const definition = getModuleDefinition(key)!;
  const configVersion = input.configVersion ?? definition.configVersion;
  if (configVersion !== definition.configVersion) {
    throw new Error(`Versión de configuración inválida para ${key}. Esperada: ${definition.configVersion}.`);
  }
  const current = await controlDb.companyModule.findUnique({
    where: { companyId_key: { companyId: input.companyId, key } },
  });

  return controlDb.$transaction(async (tx) => {
    const module = await tx.companyModule.upsert({
      where: { companyId_key: { companyId: input.companyId, key } },
      create: {
        companyId: input.companyId,
        key,
        enabled: input.enabled,
        configVersion,
        ...(input.config !== undefined ? { config: input.config } : {}),
      },
      update: {
        enabled: input.enabled,
        configVersion,
        ...(input.config !== undefined ? { config: input.config } : {}),
      },
    });
    await recordAuditLog({
      db: tx,
      companyId: input.companyId,
      userId: input.actorUserId,
      action: AUDIT_ACTIONS.PLATFORM_MODULE_CHANGE,
      entityType: "CompanyModule",
      entityId: module.id,
      before: current ? { key: current.key, enabled: current.enabled, configVersion: current.configVersion, config: current.config } : null,
      after: { key: module.key, enabled: module.enabled, configVersion: module.configVersion, config: module.config },
    });
    return module;
  });
}

export async function checkPlatformTenantHealth(input: { actorUserId: string; companyId: string }) {
  const connection = await controlDb.tenantConnection.findUnique({ where: { companyId: input.companyId } });
  if (!connection) throw new Error("La empresa no posee TenantConnection.");

  let ok = false;
  let message = "OK";
  try {
    if (connection.status !== "ACTIVE") {
      throw new Error(`Tenant no activo (${connection.status}).`);
    }
    const db = connection.mode === "SHARED_DATABASE" ? controlDb : await getTenantDb({ companyId: input.companyId });
    await db.$queryRaw`SELECT 1`;
    ok = true;
  } catch (error) {
    message = error instanceof Error ? error.message : "Health check fallido.";
  }

  const checkedAt = new Date();
  await controlDb.$transaction(async (tx) => {
    await tx.tenantConnection.update({
      where: { companyId: input.companyId },
      data: { lastHealthCheckAt: checkedAt, lastHealthCheckOk: ok },
    });
    await recordAuditLog({
      db: tx,
      companyId: input.companyId,
      userId: input.actorUserId,
      action: AUDIT_ACTIONS.PLATFORM_TENANT_HEALTH_CHECK,
      entityType: "TenantConnection",
      entityId: connection.id,
      after: { ok, checkedAt, message },
    });
  });

  return { ok, checkedAt, message };
}

export async function listPlatformCompanyAuditLogs(companyId: string, take = 100) {
  return controlDb.auditLog.findMany({
    where: { companyId, action: { startsWith: "PLATFORM_" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.min(Math.max(take, 1), 200),
  });
}

export async function listPlatformAuditLogs(take = 100) {
  return controlDb.auditLog.findMany({
    where: { action: { startsWith: "PLATFORM_" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.min(Math.max(take, 1), 200),
  });
}
