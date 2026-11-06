import { createHash, randomBytes } from "node:crypto";

import type { Prisma } from "@/generated/prisma/client";
import { controlDb } from "@/lib/control-db";
import { sendInvitationEmail } from "@/lib/email";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLog } from "@/modules/audit/service";
import { assignSystemRoleToMembership, ensureSystemRolesForCompany } from "@/modules/rbac/service";
import { getTenantDb, invalidateTenantDb } from "@/modules/tenancy/tenant-db";
import { ensureTenantControlPlane } from "@/modules/tenancy/registry";

const INITIAL_OWNER_INVITATION_TTL_HOURS = 72;

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function generateUniqueCompanySlug(companyName: string) {
  const base = normalizeSlug(companyName) || "empresa";
  let slug = base;
  let suffix = 2;
  while (await controlDb.company.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${base}-${suffix++}`;
  }
  return slug;
}

function appUrl() {
  return (process.env.APP_URL?.trim() || process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
}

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
  actorUserId: string;
  companyName: string;
  ownerEmail: string;
  planKey?: string;
}) {
  const companyName = input.companyName.trim();
  const ownerEmail = normalizeEmail(input.ownerEmail);
  if (!companyName) throw new Error("El nombre de la empresa es obligatorio.");
  if (!ownerEmail) throw new Error("El email del primer OWNER es obligatorio.");

  const slug = await generateUniqueCompanySlug(companyName);
  const existingOwner = await controlDb.user.findUnique({ where: { email: ownerEmail } });
  const invitationToken = existingOwner ? null : randomBytes(32).toString("base64url");
  const invitationHash = invitationToken
    ? createHash("sha256").update(invitationToken).digest("hex")
    : null;

  const result = await controlDb.$transaction(async (tx) => {
    const company = await tx.company.create({ data: { name: companyName, slug } });
    await ensureTenantControlPlane(company.id, tx);
    await ensureSystemRolesForCompany(company.id, tx);

    if (input.planKey?.trim()) {
      await tx.subscription.update({
        where: { companyId: company.id },
        data: { planKey: input.planKey.trim() },
      });
    }

    let ownerMembershipId: string | null = null;
    let invitationId: string | null = null;

    if (existingOwner) {
      const membership = await tx.companyUser.upsert({
        where: { userId_companyId: { userId: existingOwner.id, companyId: company.id } },
        create: {
          userId: existingOwner.id,
          companyId: company.id,
          role: "OWNER",
          status: "ACTIVE",
          lastAccessedAt: new Date(),
        },
        update: { role: "OWNER", status: "ACTIVE" },
      });
      ownerMembershipId = membership.id;
      await assignSystemRoleToMembership({
        companyUserId: membership.id,
        companyId: company.id,
        role: "OWNER",
        db: tx,
      });
    } else {
      const invitation = await tx.companyInvitation.create({
        data: {
          companyId: company.id,
          email: ownerEmail,
          role: "OWNER",
          tokenHash: invitationHash!,
          expiresAt: new Date(Date.now() + INITIAL_OWNER_INVITATION_TTL_HOURS * 60 * 60 * 1000),
          invitedById: input.actorUserId,
        },
      });
      invitationId = invitation.id;
    }

    await recordAuditLog({
      db: tx,
      companyId: company.id,
      userId: input.actorUserId,
      action: AUDIT_ACTIONS.PLATFORM_COMPANY_CREATE,
      entityType: "Company",
      entityId: company.id,
      after: {
        name: company.name,
        slug: company.slug,
        ownerEmail,
        ownerAssigned: Boolean(ownerMembershipId),
        ownerInvitationCreated: Boolean(invitationId),
      },
    });

    return { company, ownerMembershipId, invitationId };
  });

  let invitationUrl: string | null = null;
  let emailSent = false;
  if (invitationToken && result.invitationId) {
    invitationUrl = `${appUrl()}/invite/${encodeURIComponent(invitationToken)}`;
    const invitation = await controlDb.companyInvitation.findUnique({
      where: { id: result.invitationId },
      include: { company: true },
    });
    if (invitation) {
      const sent = await sendInvitationEmail({
        to: invitation.email,
        inviterName: "Yacaré Platform Admin",
        companyName: invitation.company.name,
        invitationUrl,
        expiresAt: invitation.expiresAt,
      });
      emailSent = sent.sent;
    }
  }

  return { ...result, invitationUrl, emailSent };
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
}) {
  const key = input.key.trim().toLowerCase();
  if (!key) throw new Error("La clave del módulo es obligatoria.");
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
        ...(input.config !== undefined ? { config: input.config } : {}),
      },
      update: {
        enabled: input.enabled,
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
      before: current ? { key: current.key, enabled: current.enabled, config: current.config } : null,
      after: { key: module.key, enabled: module.enabled, config: module.config },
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

export async function listPlatformAuditLogs(take = 100) {
  return controlDb.auditLog.findMany({
    where: { action: { startsWith: "PLATFORM_" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.min(Math.max(take, 1), 200),
  });
}
