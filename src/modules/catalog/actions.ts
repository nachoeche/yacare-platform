import { prisma } from "@/lib/prisma";

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function createCategory(
  companyId: string,
  name: string
) {
  const baseSlug = normalizeSlug(name);

  let slug = baseSlug;
  let suffix = 2;

  while (
    await prisma.category.findUnique({
      where: {
        companyId_slug: {
          companyId,
          slug,
        },
      },
    })
  ) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  return prisma.category.create({
    data: {
      companyId,
      name,
      slug,
    },
  });
}

type CreateCatalogItemInput = {
  companyId: string;
  categoryId?: string;
  type: "PRODUCT" | "SERVICE";
  name: string;
  description?: string;
  sku?: string;
  unit?: string;
  cost?: number;
  price?: number;
  trackStock?: boolean;
};

export async function createCatalogItem(
  input: CreateCatalogItemInput
) {
  return prisma.catalogItem.create({
    data: {
      companyId: input.companyId,
      categoryId: input.categoryId || null,
      type: input.type,
      name: input.name,
      description: input.description || null,
      sku: input.sku || null,
      unit: input.unit || null,
      cost: input.cost,
      price: input.price,
      trackStock:
        input.type === "SERVICE"
          ? false
          : input.trackStock ?? false,
      isActive: true,
    },
  });
}