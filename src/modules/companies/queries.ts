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
    orderBy: {
      createdAt: "asc",
    },
  });
}