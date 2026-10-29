import { prisma } from "@/lib/prisma";
import type { ClientModuleDb } from "./db";

export async function getClients(
  companyId: string,
  db: ClientModuleDb = prisma
) {
  return db.client.findMany({
    where: {
      companyId,
    },
    include: {
      _count: {
        select: { quotes: true, operations: true, payments: true, guarantees: true, invoices: true, accountEntries: true },
      },
    },
    orderBy: {
      name: "asc",
    },
  });
}

export async function getClientById(
  companyId: string,
  clientId: string,
  db: ClientModuleDb = prisma
) {
  return db.client.findFirst({
    where: {
      id: clientId,
      companyId,
    },
  });
}