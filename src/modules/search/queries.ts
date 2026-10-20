import { prisma } from "@/lib/prisma";

export type GlobalSearchResult = {
  id: string;
  type:
    | "CLIENT"
    | "CATALOG_ITEM"
    | "RESOURCE"
    | "PACK"
    | "QUOTE"
    | "OPERATION";
  title: string;
  subtitle: string | null;
  href: string;
};

export async function searchGlobal(
  companyId: string,
  rawQuery: string
): Promise<GlobalSearchResult[]> {
  const query = rawQuery.trim();

  if (query.length < 2) {
    return [];
  }

  const [clients, catalogItems, resources, packs, quotes, operations] =
    await Promise.all([
      prisma.client.findMany({
        where: {
          companyId,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { legalName: { contains: query, mode: "insensitive" } },
            { taxId: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          legalName: true,
          email: true,
        },
        orderBy: { name: "asc" },
        take: 4,
      }),

      prisma.catalogItem.findMany({
        where: {
          companyId,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { sku: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          sku: true,
          type: true,
        },
        orderBy: { name: "asc" },
        take: 4,
      }),

      prisma.resource.findMany({
        where: {
          companyId,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { type: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          type: true,
        },
        orderBy: { name: "asc" },
        take: 4,
      }),

      prisma.pack.findMany({
        where: {
          companyId,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          description: true,
        },
        orderBy: { name: "asc" },
        take: 4,
      }),

      prisma.quote.findMany({
        where: {
          companyId,
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
            { client: { is: { name: { contains: query, mode: "insensitive" } } } },
          ],
        },
        select: {
          id: true,
          title: true,
          status: true,
          client: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),

      prisma.operation.findMany({
        where: {
          companyId,
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
            { location: { contains: query, mode: "insensitive" } },
            { client: { is: { name: { contains: query, mode: "insensitive" } } } },
          ],
        },
        select: {
          id: true,
          name: true,
          status: true,
          client: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
    ]);

  return [
    ...clients.map((item) => ({
      id: item.id,
      type: "CLIENT" as const,
      title: item.name,
      subtitle: item.legalName || item.email || "Cliente",
      href: "/dashboard/clients",
    })),
    ...catalogItems.map((item) => ({
      id: item.id,
      type: "CATALOG_ITEM" as const,
      title: item.name,
      subtitle:
        [item.type === "PRODUCT" ? "Producto" : "Servicio", item.sku]
          .filter(Boolean)
          .join(" · ") || null,
      href: "/dashboard/products",
    })),
    ...resources.map((item) => ({
      id: item.id,
      type: "RESOURCE" as const,
      title: item.name,
      subtitle: item.type || "Recurso",
      href: "/dashboard/resources",
    })),
    ...packs.map((item) => ({
      id: item.id,
      type: "PACK" as const,
      title: item.name,
      subtitle: "Pack",
      href: "/dashboard/packs",
    })),
    ...quotes.map((item) => ({
      id: item.id,
      type: "QUOTE" as const,
      title: item.title,
      subtitle: [item.client?.name, item.status].filter(Boolean).join(" · ") || null,
      href: `/dashboard/quotes/${item.id}`,
    })),
    ...operations.map((item) => ({
      id: item.id,
      type: "OPERATION" as const,
      title: item.name,
      subtitle: [item.client?.name, item.status].filter(Boolean).join(" · ") || null,
      href: `/dashboard/operations/${item.id}`,
    })),
  ].slice(0, 20);
}
