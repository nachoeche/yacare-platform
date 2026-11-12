import { prisma } from "@/lib/prisma";
import type { ClientModuleDb } from "./db";
import { pageQuery } from "@/lib/server-pagination";

export async function getClients(
  companyId: string,
  db: ClientModuleDb = prisma,
  page?: number,
  q = ""
) {
  return db.client.findMany({
    where: {
      companyId,
      ...(q ? { OR: [
        { name: { contains: q, mode: "insensitive" as const } },
        { legalName: { contains: q, mode: "insensitive" as const } },
        { taxId: { contains: q, mode: "insensitive" as const } },
        { email: { contains: q, mode: "insensitive" as const } },
        { phone: { contains: q, mode: "insensitive" as const } },
      ] } : {}),
    },
    include: {
      _count: {
        select: { quotes: true, operations: true, payments: true, guarantees: true, invoices: true, accountEntries: true },
      },
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    ...(page ? pageQuery(page) : {}),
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