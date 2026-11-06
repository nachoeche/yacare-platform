import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS } from "@/modules/rbac/permissions";

export async function requireCompanyManager(userId: string, companyId: string) {
  const { session, tenant, membership } = await requirePermission(PERMISSIONS.USERS_MANAGE);

  if (session.user.id !== userId || tenant.companyId !== companyId) {
    throw new Error("No tenés permisos para administrar usuarios de esta empresa.");
  }

  return prisma.companyUser.findUniqueOrThrow({
    where: { id: membership.id },
    include: {
      company: true,
      user: { select: { id: true, name: true, email: true } },
    },
  });
}

export async function updateMembershipStatus(input: {
  actorUserId: string;
  companyId: string;
  membershipId: string;
  status: "ACTIVE" | "INACTIVE";
}) {
  const actor = await requireCompanyManager(input.actorUserId, input.companyId);

  const target = await prisma.companyUser.findFirst({
    where: {
      id: input.membershipId,
      companyId: input.companyId,
    },
  });

  if (!target) {
    throw new Error("La membresía no existe en esta empresa.");
  }

  if (target.userId === input.actorUserId && input.status === "INACTIVE") {
    throw new Error("No podés desactivar tu propia membresía.");
  }

  if (actor.role === "ADMIN" && target.role === "OWNER") {
    throw new Error("Un administrador no puede modificar a un OWNER.");
  }

  if (target.role === "OWNER" && input.status === "INACTIVE") {
    const activeOwners = await prisma.companyUser.count({
      where: {
        companyId: input.companyId,
        role: "OWNER",
        status: "ACTIVE",
      },
    });

    if (activeOwners <= 1) {
      throw new Error("La empresa debe conservar al menos un OWNER activo.");
    }
  }

  const updated = await prisma.companyUser.update({
    where: { id: target.id },
    data: { status: input.status },
  });

  if (input.status === "INACTIVE") {
    await prisma.user.updateMany({
      where: {
        id: target.userId,
        activeCompanyId: input.companyId,
      },
      data: { activeCompanyId: null },
    });
  }

  return updated;
}
