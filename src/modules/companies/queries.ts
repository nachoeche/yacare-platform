import { prisma } from "@/lib/prisma";

export async function getUserCompanies(userId: string) {
  return prisma.companyUser.findMany({
    where: {
      userId,
      status: "ACTIVE",
    },
    include: {
      company: true,
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
}

export async function getCompanyMembers(companyId: string) {
  return prisma.companyUser.findMany({
    where: { companyId },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          sessions: {
            select: { updatedAt: true },
            orderBy: { updatedAt: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
  });
}

export async function getCompanyInvitations(companyId: string) {
  return prisma.companyInvitation.findMany({
    where: {
      companyId,
      status: "PENDING",
    },
    include: {
      invitedBy: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}
