import { redirect } from "next/navigation";

import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/session";
import { getMembershipPermissions } from "@/modules/rbac/service";

export type TenantContext = {
  userId: string;
  companyId: string;
  membershipId: string;
  membershipStatus: "ACTIVE";
  role: "OWNER" | "ADMIN" | "MEMBER";
  permissions: string[];
  company: {
    id: string;
    name: string;
    slug: string;
  };
};

export async function resolveActiveMembership(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { activeCompanyId: true },
  });

  if (!user) {
    return null;
  }

  if (user.activeCompanyId) {
    const activeMembership = await prisma.companyUser.findFirst({
      where: {
        userId,
        companyId: user.activeCompanyId,
        status: "ACTIVE",
      },
      include: { company: true },
    });

    if (activeMembership) {
      return activeMembership;
    }
  }

  const fallbackMembership = await prisma.companyUser.findFirst({
    where: {
      userId,
      status: "ACTIVE",
    },
    include: { company: true },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });

  if (!fallbackMembership) {
    if (user.activeCompanyId) {
      await prisma.user.update({
        where: { id: userId },
        data: { activeCompanyId: null },
      });
    }

    return null;
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { activeCompanyId: fallbackMembership.companyId },
    }),
    prisma.companyUser.update({
      where: { id: fallbackMembership.id },
      data: { lastAccessedAt: new Date() },
    }),
  ]);

  return fallbackMembership;
}

export async function getTenantContext(): Promise<{
  session: NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;
  tenant: TenantContext;
  membership: NonNullable<Awaited<ReturnType<typeof resolveActiveMembership>>>;
}> {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/login");
  }

  const membership = await resolveActiveMembership(session.user.id);

  if (!membership) {
    redirect("/register");
  }

  const permissions = await getMembershipPermissions(membership.id);

  return {
    session,
    membership,
    tenant: {
      userId: session.user.id,
      companyId: membership.companyId,
      membershipId: membership.id,
      membershipStatus: "ACTIVE",
      role: membership.role,
      permissions,
      company: {
        id: membership.company.id,
        name: membership.company.name,
        slug: membership.company.slug,
      },
    },
  };
}

export async function setActiveCompanyForUser(userId: string, companyId: string) {
  const membership = await prisma.companyUser.findFirst({
    where: {
      userId,
      companyId,
      status: "ACTIVE",
    },
    select: {
      id: true,
      companyId: true,
    },
  });

  if (!membership) {
    throw new Error("No tenés acceso activo a esa empresa.");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { activeCompanyId: companyId },
    }),
    prisma.companyUser.update({
      where: { id: membership.id },
      data: { lastAccessedAt: new Date() },
    }),
  ]);

  return membership;
}
