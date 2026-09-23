import { prisma } from "@/lib/prisma";

export async function getResources(
  companyId: string
) {
  return prisma.resource.findMany({
    where: {
      companyId,
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getResourceById(
  companyId: string,
  resourceId: string
) {
  return prisma.resource.findFirst({
    where: {
      id: resourceId,
      companyId,
    },
  });
}