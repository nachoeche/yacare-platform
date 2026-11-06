import { createHash, randomBytes } from "node:crypto";

import type { Prisma } from "@/generated/prisma/client";
import { controlDb } from "@/lib/control-db";
import { sendInvitationEmail } from "@/lib/email";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLog } from "@/modules/audit/service";
import { assignSystemRoleToMembership, ensureSystemRolesForCompany } from "@/modules/rbac/service";
import { CURRENT_TENANT_SCHEMA_VERSION } from "@/modules/tenancy/constants";

const INITIAL_OWNER_INVITATION_TTL_HOURS = 72;
const DEFAULT_PLAN = "starter";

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

function normalizeModuleKeys(values: string[] | undefined) {
  return [...new Set((values ?? []).map((value) => value.trim().toLowerCase()).filter(Boolean))];
}

function appUrl() {
  return (process.env.APP_URL?.trim() || process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000").replace(/\/$/, "");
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

function safeErrorMessage(error: unknown) {
  const message = error instanceof Error ? error.message : "Error de provisioning desconocido.";
  return message.slice(0, 2000);
}

export type ProvisionCompanyInput = {
  requestKey: string;
  actorUserId: string;
  companyName: string;
  ownerEmail: string;
  planKey?: string;
  modules?: string[];
};

export async function provisionCompany(input: ProvisionCompanyInput) {
  const requestKey = input.requestKey.trim();
  const companyName = input.companyName.trim();
  const ownerEmail = normalizeEmail(input.ownerEmail);
  const planKey = input.planKey?.trim() || DEFAULT_PLAN;
  const moduleKeys = normalizeModuleKeys(input.modules);

  if (!requestKey) throw new Error("La clave de idempotencia es obligatoria.");
  if (requestKey.length > 200) throw new Error("La clave de idempotencia es demasiado larga.");
  if (!companyName) throw new Error("El nombre de la empresa es obligatorio.");
  if (!ownerEmail) throw new Error("El email del primer OWNER es obligatorio.");

  const actor = await controlDb.user.findUnique({ where: { id: input.actorUserId }, select: { id: true, platformRole: true } });
  if (!actor || actor.platformRole !== "PLATFORM_ADMIN") {
    throw new Error("Sólo un Platform Admin puede provisionar empresas.");
  }

  const existing = await controlDb.companyProvisioning.findUnique({
    where: { requestKey },
    include: { company: { include: { tenantConnection: true, subscription: true, modules: true } } },
  });

  if (existing?.status === "SUCCEEDED" && existing.company) {
    return {
      replayed: true,
      provisioning: existing,
      company: existing.company,
      invitationUrl: null,
      emailSent: false,
      ownerAssigned: false,
      ownerInvitationCreated: false,
    };
  }

  if (existing?.status === "RUNNING") {
    throw new Error("Ya existe un provisioning en curso con esta clave de idempotencia.");
  }

  let provisioning;
  if (existing) {
    provisioning = await controlDb.companyProvisioning.update({
      where: { id: existing.id },
      data: {
        status: "RUNNING",
        errorMessage: null,
        startedAt: new Date(),
        completedAt: null,
        companyName,
        ownerEmail,
        planKey,
        requestedModules: moduleKeys as Prisma.InputJsonValue,
      },
    });
  } else {
    try {
      provisioning = await controlDb.companyProvisioning.create({
        data: {
          requestKey,
          actorUserId: input.actorUserId,
          companyName,
          ownerEmail,
          planKey,
          requestedModules: moduleKeys as Prisma.InputJsonValue,
        },
      });
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") {
        const concurrent = await controlDb.companyProvisioning.findUnique({ where: { requestKey } });
        if (concurrent?.status === "SUCCEEDED" && concurrent.companyId) {
          const company = await controlDb.company.findUnique({
            where: { id: concurrent.companyId },
            include: { tenantConnection: true, subscription: true, modules: true },
          });
          if (company) {
            return {
              replayed: true,
              provisioning: concurrent,
              company,
              invitationUrl: null,
              emailSent: false,
              ownerAssigned: false,
              ownerInvitationCreated: false,
            };
          }
        }
        throw new Error("Ya existe un provisioning en curso con esta clave de idempotencia.");
      }
      throw error;
    }
  }

  const existingOwner = await controlDb.user.findUnique({ where: { email: ownerEmail } });
  const invitationToken = existingOwner ? null : randomBytes(32).toString("base64url");
  const invitationHash = invitationToken ? createHash("sha256").update(invitationToken).digest("hex") : null;
  const slug = await generateUniqueCompanySlug(companyName);

  try {
    const result = await controlDb.$transaction(async (tx) => {
      const company = await tx.company.create({ data: { name: companyName, slug } });

      const tenantConnection = await tx.tenantConnection.create({
        data: {
          companyId: company.id,
          mode: "SHARED_DATABASE",
          status: "PROVISIONING",
          provider: "postgresql",
          schemaVersion: CURRENT_TENANT_SCHEMA_VERSION,
          migrationStatus: "CURRENT",
        },
      });

      const subscription = await tx.subscription.create({
        data: { companyId: company.id, planKey, status: "TRIAL" },
      });

      if (moduleKeys.length) {
        await tx.companyModule.createMany({
          data: moduleKeys.map((key) => ({ companyId: company.id, key, enabled: true })),
          skipDuplicates: true,
        });
      }

      await ensureSystemRolesForCompany(company.id, tx);

      let ownerMembershipId: string | null = null;
      let invitationId: string | null = null;

      if (existingOwner) {
        const membership = await tx.companyUser.create({
          data: {
            userId: existingOwner.id,
            companyId: company.id,
            role: "OWNER",
            status: "ACTIVE",
            lastAccessedAt: new Date(),
          },
        });
        ownerMembershipId = membership.id;
        await assignSystemRoleToMembership({ companyUserId: membership.id, companyId: company.id, role: "OWNER", db: tx });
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

      const activeConnection = await tx.tenantConnection.update({
        where: { id: tenantConnection.id },
        data: { status: "ACTIVE", lastMigrationAt: new Date() },
      });

      await tx.companyProvisioning.update({
        where: { id: provisioning.id },
        data: { status: "SUCCEEDED", companyId: company.id, completedAt: new Date(), errorMessage: null },
      });

      await recordAuditLog({
        db: tx,
        companyId: company.id,
        userId: input.actorUserId,
        action: AUDIT_ACTIONS.PLATFORM_COMPANY_PROVISION,
        entityType: "Company",
        entityId: company.id,
        after: {
          provisioningId: provisioning.id,
          requestKey,
          name: company.name,
          slug: company.slug,
          ownerEmail,
          ownerAssigned: Boolean(ownerMembershipId),
          ownerInvitationCreated: Boolean(invitationId),
          planKey,
          modules: moduleKeys,
          tenantStatus: activeConnection.status,
        },
      });

      return { company, tenantConnection: activeConnection, subscription, ownerMembershipId, invitationId };
    });

    let invitationUrl: string | null = null;
    let emailSent = false;

    if (invitationToken && result.invitationId) {
      invitationUrl = `${appUrl()}/invite/${encodeURIComponent(invitationToken)}`;
      const invitation = await controlDb.companyInvitation.findUnique({ where: { id: result.invitationId }, include: { company: true } });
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

    return {
      replayed: false,
      provisioning: await controlDb.companyProvisioning.findUnique({ where: { id: provisioning.id } }),
      ...result,
      invitationUrl,
      emailSent,
      ownerAssigned: Boolean(result.ownerMembershipId),
      ownerInvitationCreated: Boolean(result.invitationId),
    };
  } catch (error) {
    await controlDb.companyProvisioning.update({
      where: { id: provisioning.id },
      data: { status: "FAILED", errorMessage: safeErrorMessage(error), completedAt: new Date() },
    });
    throw error;
  }
}

export async function listCompanyProvisionings(take = 50) {
  return controlDb.companyProvisioning.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(Math.max(take, 1), 200),
    include: { company: { select: { id: true, name: true, slug: true } }, actor: { select: { id: true, name: true, email: true } } },
  });
}
