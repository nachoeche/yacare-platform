import { prisma } from "@/lib/prisma";

export async function getClients(
  companyId: string
) {
  return prisma.client.findMany({
    where: {
      companyId,
    },
    include: {
      _count: {
        select: { quotes: true, operations: true },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getClientById(
  companyId: string,
  clientId: string
) {
  return prisma.client.findFirst({
    where: {
      id: clientId,
      companyId,
    },
  });
}