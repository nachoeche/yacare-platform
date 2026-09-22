import { prisma } from "@/lib/prisma";

export async function getCatalogItems(companyId: string) {
  return prisma.catalogItem.findMany({
    where: {
      companyId,
    },
    include: {
      category: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function getCategories(companyId: string) {
  return prisma.category.findMany({
    where: {
      companyId,
    },
    orderBy: {
      name: "asc",
    },
  });
}