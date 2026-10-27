import type { Prisma } from "@/generated/prisma/client";

import { controlDb } from "@/lib/control-db";
import { CURRENT_TENANT_SCHEMA_VERSION } from "@/modules/tenancy/constants";
import { invalidateTenantDb } from "@/modules/tenancy/tenant-db";

type ControlTransaction = Prisma.TransactionClient;
type ControlDb = typeof controlDb | ControlTransaction;

export async function ensureTenantControlPlane(
  companyId: string,
  db: ControlDb = controlDb
) {
  const [connection, subscription] = await Promise.all([
    db.tenantConnection.upsert({
      where: { companyId },
      create: {
        companyId,
        mode: "SHARED_DATABASE",
        status: "ACTIVE",
        provider: "postgresql",
        schemaVersion: CURRENT_TENANT_SCHEMA_VERSION,
        migrationStatus: "CURRENT",
      },
      update: {},
    }),
    db.subscription.upsert({
      where: { companyId },
      create: {
        companyId,
        planKey: "starter",
        status: "TRIAL",
      },
      update: {},
    }),
  ]);

  return { connection, subscription };
}

export async function configureDedicatedTenant(input: {
  companyId: string;
  secretRef: string;
  host?: string;
  port?: number;
  databaseName?: string;
  sslMode?: string;
}) {
  if (!input.secretRef.startsWith("env:")) {
    throw new Error("La credencial debe almacenarse como secretRef, no como URL plana.");
  }

  const connection = await controlDb.tenantConnection.update({
    where: { companyId: input.companyId },
    data: {
      mode: "DEDICATED_DATABASE",
      status: "PROVISIONING",
      secretRef: input.secretRef,
      host: input.host?.trim() || null,
      port: input.port ?? null,
      databaseName: input.databaseName?.trim() || null,
      sslMode: input.sslMode?.trim() || null,
      migrationStatus: "PENDING",
    },
  });

  await invalidateTenantDb(input.companyId);
  return connection;
}

export async function activateTenantConnection(companyId: string) {
  const connection = await controlDb.tenantConnection.findUnique({
    where: { companyId },
    select: { migrationStatus: true },
  });

  if (!connection) throw new Error("TenantConnection inexistente.");
  if (connection.migrationStatus !== "CURRENT") {
    throw new Error("No se puede activar un tenant con migraciones pendientes o fallidas.");
  }

  return controlDb.tenantConnection.update({
    where: { companyId },
    data: { status: "ACTIVE" },
  });
}

export async function rotateTenantSecretReference(input: {
  companyId: string;
  secretRef: string;
}) {
  if (!input.secretRef.startsWith("env:")) {
    throw new Error("La credencial debe referenciar un secreto administrado.");
  }

  const connection = await controlDb.tenantConnection.update({
    where: { companyId: input.companyId },
    data: {
      secretRef: input.secretRef,
      credentialsRotatedAt: new Date(),
    },
  });

  await invalidateTenantDb(input.companyId);
  return connection;
}

export async function archiveTenantConnection(companyId: string) {
  const connection = await controlDb.tenantConnection.update({
    where: { companyId },
    data: { status: "ARCHIVED" },
  });

  await invalidateTenantDb(companyId);
  return connection;
}

export async function markTenantBackup(companyId: string, metadata?: Prisma.InputJsonValue) {
  return controlDb.tenantConnection.update({
    where: { companyId },
    data: {
      lastBackupAt: new Date(),
      ...(metadata ? { metadata } : {}),
    },
  });
}

export async function markTenantRestore(companyId: string) {
  return controlDb.tenantConnection.update({
    where: { companyId },
    data: {
      lastRestoreAt: new Date(),
      status: "MIGRATION_REQUIRED",
      migrationStatus: "PENDING",
    },
  });
}

export async function markTenantMigration(input: {
  companyId: string;
  schemaVersion: string;
  status: "CURRENT" | "PENDING" | "RUNNING" | "FAILED";
}) {
  return controlDb.tenantConnection.update({
    where: { companyId: input.companyId },
    data: {
      schemaVersion: input.schemaVersion,
      migrationStatus: input.status,
      status:
        input.status === "CURRENT"
          ? "ACTIVE"
          : input.status === "FAILED"
            ? "ERROR"
            : "MIGRATION_REQUIRED",
      lastMigrationAt: input.status === "CURRENT" ? new Date() : undefined,
    },
  });
}
