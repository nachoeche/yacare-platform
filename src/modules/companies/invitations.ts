import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import { sendInvitationEmail } from "@/lib/email";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { assignSystemRoleToMembership } from "@/modules/rbac/service";

const INVITATION_TTL_HOURS = 72;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashInvitationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function getAppUrl() {
  return (
    process.env.APP_URL?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

function buildInvitationUrl(token: string) {
  return `${getAppUrl()}/invite/${encodeURIComponent(token)}`;
}

async function createInvitationRecord(input: {
  companyId: string;
  invitedById: string;
  email: string;
  role: "ADMIN" | "MEMBER";
}) {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashInvitationToken(token);
  const expiresAt = new Date(Date.now() + INVITATION_TTL_HOURS * 60 * 60 * 1000);

  const invitation = await prisma.companyInvitation.create({
    data: {
      companyId: input.companyId,
      invitedById: input.invitedById,
      email: normalizeEmail(input.email),
      role: input.role,
      tokenHash,
      expiresAt,
    },
    include: {
      company: true,
      invitedBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return {
    invitation,
    token,
    invitationUrl: buildInvitationUrl(token),
  };
}

export async function createCompanyInvitation(input: {
  actorUserId: string;
  companyId: string;
  email: string;
  role: "ADMIN" | "MEMBER";
}) {
  const { session: actorSession, tenant } = await requirePermission(PERMISSIONS.USERS_INVITE);
  if (actorSession.user.id !== input.actorUserId || tenant.companyId !== input.companyId) {
    throw new Error("No tenés permisos para invitar usuarios en esta empresa.");
  }
  const email = normalizeEmail(input.email);

  if (!email) {
    throw new Error("El email es obligatorio.");
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    const existingMembership = await prisma.companyUser.findUnique({
      where: {
        userId_companyId: {
          userId: existingUser.id,
          companyId: input.companyId,
        },
      },
      select: { status: true },
    });

    if (existingMembership?.status === "ACTIVE") {
      throw new Error("Ese usuario ya pertenece a la empresa.");
    }

    if (existingMembership?.status === "INACTIVE") {
      throw new Error("Ese usuario ya tiene una membresía inactiva. Reactivala desde Usuarios.");
    }
  }

  await prisma.companyInvitation.updateMany({
    where: {
      companyId: input.companyId,
      email,
      status: "PENDING",
    },
    data: {
      status: "REVOKED",
      revokedAt: new Date(),
    },
  });

  const created = await createInvitationRecord({
    companyId: input.companyId,
    invitedById: input.actorUserId,
    email,
    role: input.role,
  });

  const emailResult = await sendInvitationEmail({
    to: email,
    inviterName: actorSession.user.name,
    companyName: created.invitation.company.name,
    invitationUrl: created.invitationUrl,
    expiresAt: created.invitation.expiresAt,
  });

  await recordAuditLogSafe({
    companyId: input.companyId,
    userId: input.actorUserId,
    action: AUDIT_ACTIONS.USER_INVITE,
    entityType: "CompanyInvitation",
    entityId: created.invitation.id,
    after: {
      email: created.invitation.email,
      role: created.invitation.role,
      status: created.invitation.status,
      expiresAt: created.invitation.expiresAt,
    },
    metadata: {
      emailSent: emailResult.sent,
    },
  });

  return {
    invitation: created.invitation,
    invitationUrl: created.invitationUrl,
    emailSent: emailResult.sent,
    emailReason: emailResult.sent ? null : emailResult.reason,
  };
}

export async function resendCompanyInvitation(input: {
  actorUserId: string;
  companyId: string;
  invitationId: string;
}) {
  const { session, tenant } = await requirePermission(PERMISSIONS.USERS_INVITE);
  if (session.user.id !== input.actorUserId || tenant.companyId !== input.companyId) {
    throw new Error("No tenés permisos para administrar invitaciones de esta empresa.");
  }

  const current = await prisma.companyInvitation.findFirst({
    where: {
      id: input.invitationId,
      companyId: input.companyId,
      status: "PENDING",
    },
  });

  if (!current) {
    throw new Error("La invitación ya no está disponible.");
  }

  await prisma.companyInvitation.update({
    where: { id: current.id },
    data: {
      status: "REVOKED",
      revokedAt: new Date(),
    },
  });

  return createCompanyInvitation({
    actorUserId: input.actorUserId,
    companyId: input.companyId,
    email: current.email,
    role: current.role === "ADMIN" ? "ADMIN" : "MEMBER",
  });
}

export async function revokeCompanyInvitation(input: {
  actorUserId: string;
  companyId: string;
  invitationId: string;
}) {
  const { session, tenant } = await requirePermission(PERMISSIONS.USERS_INVITE);
  if (session.user.id !== input.actorUserId || tenant.companyId !== input.companyId) {
    throw new Error("No tenés permisos para administrar invitaciones de esta empresa.");
  }

  const result = await prisma.companyInvitation.updateMany({
    where: {
      id: input.invitationId,
      companyId: input.companyId,
      status: "PENDING",
    },
    data: {
      status: "REVOKED",
      revokedAt: new Date(),
    },
  });

  if (result.count !== 1) {
    throw new Error("La invitación ya no está disponible.");
  }
}

export async function getInvitationPreview(token: string) {
  if (!token) {
    return null;
  }

  const invitation = await prisma.companyInvitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    include: {
      company: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!invitation) {
    return null;
  }

  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    company: invitation.company,
    status: invitation.status,
    expiresAt: invitation.expiresAt,
    valid:
      invitation.status === "PENDING" &&
      invitation.expiresAt.getTime() > Date.now(),
  };
}

export async function acceptCompanyInvitation(input: {
  token: string;
  userId: string;
  userEmail: string;
}) {
  const tokenHash = hashInvitationToken(input.token);
  const invitation = await prisma.companyInvitation.findUnique({
    where: { tokenHash },
  });

  if (!invitation) {
    throw new Error("La invitación no existe.");
  }

  if (invitation.status !== "PENDING") {
    throw new Error("La invitación ya fue utilizada o revocada.");
  }

  if (invitation.expiresAt.getTime() <= Date.now()) {
    throw new Error("La invitación venció.");
  }

  if (normalizeEmail(input.userEmail) !== invitation.email) {
    throw new Error("La invitación pertenece a otro email.");
  }

  return prisma.$transaction(async (tx) => {
    const claimed = await tx.companyInvitation.updateMany({
      where: {
        id: invitation.id,
        status: "PENDING",
        expiresAt: { gt: new Date() },
      },
      data: {
        status: "ACCEPTED",
        acceptedAt: new Date(),
      },
    });

    if (claimed.count !== 1) {
      throw new Error("La invitación ya no está disponible.");
    }

    const membership = await tx.companyUser.upsert({
      where: {
        userId_companyId: {
          userId: input.userId,
          companyId: invitation.companyId,
        },
      },
      create: {
        userId: input.userId,
        companyId: invitation.companyId,
        role: invitation.role,
        status: "ACTIVE",
        lastAccessedAt: new Date(),
      },
      update: {
        role: invitation.role,
        status: "ACTIVE",
        lastAccessedAt: new Date(),
      },
    });

    await assignSystemRoleToMembership({
      companyUserId: membership.id,
      companyId: invitation.companyId,
      role: invitation.role,
      db: tx,
    });

    await tx.user.update({
      where: { id: input.userId },
      data: { activeCompanyId: invitation.companyId },
    });

    return membership;
  });
}
