import { prisma } from "@/lib/prisma";
import {
  applyReturnableStockDelta,
  ensureReturnableInventoryInitialized,
  initializeReturnableInventory,
} from "@/modules/returnable-inventory/service";

type CatalogOperationalTypeValue =
  | "CONSUMABLE"
  | "RETURNABLE"
  | "NON_STOCK";

function normalizeCatalogOperationalState(input: {
  type: "PRODUCT" | "SERVICE";
  operationalType?: CatalogOperationalTypeValue;
  trackStock?: boolean;
}) {
  if (input.type === "SERVICE") {
    return {
      operationalType: null,
      trackStock: false,
    } as const;
  }

  const operationalType =
    input.operationalType ??
    (input.trackStock ? "CONSUMABLE" : "NON_STOCK");

  return {
    operationalType,
    trackStock: operationalType !== "NON_STOCK",
  } as const;
}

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
  operationalType?: CatalogOperationalTypeValue;
  name: string;
  description?: string;
  sku?: string;
  unit?: string;
  cost?: number;
  price?: number;
  trackStock?: boolean;
  initialStock?: number;
  minStock?: number;
};

export async function createCatalogItem(
  input: CreateCatalogItemInput
) {
  return prisma.$transaction(async (tx) => {
    const operationalState =
      normalizeCatalogOperationalState(input);

    const {
      operationalType,
      trackStock,
    } = operationalState;

    const item = await tx.catalogItem.create({
      data: {
        companyId: input.companyId,
        categoryId: input.categoryId || null,
        type: input.type,
        operationalType,
        name: input.name,
        description: input.description || null,
        sku: input.sku || null,
        unit: input.unit || null,
        cost: input.cost,
        price: input.price,
        minStock: trackStock ? input.minStock ?? null : null,
        trackStock,
        isActive: true,
      },
    });

    if (
      input.type === "PRODUCT" &&
      trackStock &&
      input.initialStock !== undefined &&
      input.initialStock > 0
    ) {
      await tx.stockMovement.create({
        data: {
          companyId: input.companyId,
          catalogItemId: item.id,
          type: "INITIAL",
          quantity: input.initialStock,
          note: "Stock inicial",
        },
      });

      if (operationalType === "RETURNABLE") {
        await initializeReturnableInventory(
          tx,
          input.companyId,
          item.id,
          input.initialStock,
          "Stock inicial"
        );
      }
    }

    return item;
  });
}

type UpdateCatalogItemInput = {
  companyId: string;
  itemId: string;
  categoryId?: string;
  type: "PRODUCT" | "SERVICE";
  operationalType?: CatalogOperationalTypeValue;
  name: string;
  description?: string;
  sku?: string;
  unit?: string;
  cost?: number;
  price?: number;
  trackStock?: boolean;
  minStock?: number;
  isActive?: boolean;
};

export async function updateCatalogItem(
  input: UpdateCatalogItemInput
) {
  const { operationalType, trackStock } =
    normalizeCatalogOperationalState(input);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.catalogItem.findFirst({
      where: { id: input.itemId, companyId: input.companyId },
      select: { id: true, operationalType: true },
    });

    if (!existing) {
      throw new Error("Catalog item not found");
    }

    if (
      existing.operationalType === "RETURNABLE" &&
      operationalType !== "RETURNABLE"
    ) {
      const activePhysical = await tx.returnableInventoryBalance.aggregate({
        where: {
          companyId: input.companyId,
          catalogItemId: input.itemId,
          state: {
            in: [
              "PREPARED",
              "DELIVERED",
              "RETURNED",
              "DAMAGED",
              "IN_REPAIR",
              "LOST",
            ],
          },
        },
        _sum: { quantity: true },
      });

      if (Number(activePhysical._sum.quantity ?? 0) > 0) {
        throw new Error(
          "No se puede cambiar el comportamiento retornable mientras existan unidades fuera del depósito o pendientes de resolución."
        );
      }
    }

    const item = await tx.catalogItem.update({
      where: {
        id: input.itemId,
        companyId: input.companyId,
      },
      data: {
        categoryId: input.categoryId || null,
        type: input.type,
        operationalType,
        name: input.name,
        description: input.description || null,
        sku: input.sku || null,
        unit: input.unit || null,
        cost: input.cost,
        price: input.price,
        minStock:
          input.type === "PRODUCT" && trackStock
            ? input.minStock ?? null
            : null,
        trackStock,
        isActive: input.isActive ?? true,
      },
    });

    if (
      existing.operationalType === "RETURNABLE" &&
      operationalType !== "RETURNABLE"
    ) {
      await tx.returnableInventoryBalance.deleteMany({
        where: {
          companyId: input.companyId,
          catalogItemId: input.itemId,
        },
      });
    }

    if (operationalType === "RETURNABLE") {
      await ensureReturnableInventoryInitialized(
        tx,
        input.companyId,
        input.itemId
      );
    }

    return item;
  });
}

export async function toggleCatalogItemStatus(
  companyId: string,
  itemId: string,
  isActive: boolean
) {
  return prisma.catalogItem.update({
    where: {
      id: itemId,
      companyId,
    },
    data: {
      isActive,
    },
  });
}

export async function adjustCatalogItemStock(
  companyId: string,
  itemId: string,
  targetStock: number,
  note?: string
) {
  return prisma.$transaction(async (tx) => {
    const item = await tx.catalogItem.findFirst({
      where: {
        id: itemId,
        companyId,
      },
    });

    if (!item) {
      throw new Error("Catalog item not found");
    }

    if (item.type !== "PRODUCT" || !item.trackStock) {
      throw new Error("Item does not track stock");
    }

    const result = await tx.stockMovement.aggregate({
      where: {
        companyId,
        catalogItemId: itemId,
      },
      _sum: {
        quantity: true,
      },
    });

    const currentStock = Number(
      result._sum.quantity ?? 0
    );

    const difference = targetStock - currentStock;

    if (difference === 0) {
      return {
        currentStock,
        difference: 0,
      };
    }

    if (item.operationalType === "RETURNABLE") {
      await applyReturnableStockDelta(
        tx,
        companyId,
        itemId,
        difference,
        note?.trim() || "Ajuste manual de stock"
      );
    }

    await tx.stockMovement.create({
      data: {
        companyId,
        catalogItemId: itemId,
        type: "ADJUSTMENT",
        quantity: difference,
        note: note?.trim() || "Ajuste manual de stock",
      },
    });

    return {
      currentStock: targetStock,
      difference,
    };
  });
}

type ImportCatalogRowInput = {
  name: string;
  type: "PRODUCT" | "SERVICE";
  operationalType: CatalogOperationalTypeValue | null;
  category: string;
  sku: string;
  unit: string;
  cost: number | null;
  price: number | null;
  trackStock: boolean;
  initialStock: number | null;
  isActive: boolean;
  description: string;
};

function normalizeImportSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function importCatalogItems(
  companyId: string,
  rows: ImportCatalogRowInput[]
) {
  return prisma.$transaction(async (tx) => {
    let created = 0;
    let updated = 0;

    const categoryCache =
      new Map<string, string>();

    for (const row of rows) {
      let categoryId: string | null = null;

      /*
       * Si viene categoría:
       * - buscamos por slug dentro de la empresa
       * - si no existe, la creamos
       */
      if (row.category.trim()) {
        const categoryName =
          row.category.trim();

        const slug =
          normalizeImportSlug(categoryName);

        const cachedCategoryId =
          categoryCache.get(slug);

        if (cachedCategoryId) {
          categoryId = cachedCategoryId;
        } else {
          let category =
            await tx.category.findUnique({
              where: {
                companyId_slug: {
                  companyId,
                  slug,
                },
              },
            });

          if (!category) {
            category =
              await tx.category.create({
                data: {
                  companyId,
                  name: categoryName,
                  slug,
                },
              });
          }

          categoryId = category.id;

          categoryCache.set(
            slug,
            category.id
          );
        }
      }

      const normalizedSku =
        row.sku.trim() || null;

      /*
       * Si trae SKU buscamos si ya existe
       * dentro de esta empresa.
       */
      const existingItem =
        normalizedSku
          ? await tx.catalogItem.findUnique({
              where: {
                companyId_sku: {
                  companyId,
                  sku: normalizedSku,
                },
              },
            })
          : null;

      const { operationalType, trackStock } =
        normalizeCatalogOperationalState({
          type: row.type,
          operationalType: row.operationalType ?? undefined,
          trackStock: row.trackStock,
        });

      if (existingItem) {
        /*
         * UPDATE
         *
         * IMPORTANTE:
         * NO aplicamos initialStock en actualizaciones.
         *
         * De lo contrario volver a importar el mismo
         * archivo sumaría stock nuevamente.
         */
        if (
          existingItem.operationalType === "RETURNABLE" &&
          operationalType !== "RETURNABLE"
        ) {
          const activePhysical = await tx.returnableInventoryBalance.aggregate({
            where: {
              companyId,
              catalogItemId: existingItem.id,
              state: {
                in: ["PREPARED", "DELIVERED", "RETURNED", "DAMAGED", "IN_REPAIR", "LOST"],
              },
            },
            _sum: { quantity: true },
          });

          if (Number(activePhysical._sum.quantity ?? 0) > 0) {
            throw new Error(
              `No se puede reclasificar “${row.name}” porque posee inventario retornable fuera del depósito.`
            );
          }
        }

        await tx.catalogItem.update({
          where: {
            id: existingItem.id,
          },
          data: {
            categoryId,
            type: row.type,
            operationalType,
            name: row.name.trim(),
            description:
              row.description.trim() || null,
            unit:
              row.unit.trim() || null,
            cost:
              row.cost ?? null,
            price:
              row.price ?? null,
            trackStock,
            isActive: row.isActive,
          },
        });

        if (
          existingItem.operationalType === "RETURNABLE" &&
          operationalType !== "RETURNABLE"
        ) {
          await tx.returnableInventoryBalance.deleteMany({
            where: { companyId, catalogItemId: existingItem.id },
          });
        }

        if (operationalType === "RETURNABLE") {
          await ensureReturnableInventoryInitialized(
            tx,
            companyId,
            existingItem.id
          );
        }

        updated++;

        continue;
      }

      /*
       * CREATE
       */
      const item =
        await tx.catalogItem.create({
          data: {
            companyId,
            categoryId,
            type: row.type,
            operationalType,
            name: row.name.trim(),
            description:
              row.description.trim() || null,
            sku: normalizedSku,
            unit:
              row.unit.trim() || null,
            cost:
              row.cost ?? null,
            price:
              row.price ?? null,
            trackStock,
            isActive: row.isActive,
          },
        });

      /*
       * Stock inicial solamente al crear.
       */
      if (
        row.type === "PRODUCT" &&
        trackStock &&
        row.initialStock !== null &&
        row.initialStock > 0
      ) {
        await tx.stockMovement.create({
          data: {
            companyId,
            catalogItemId: item.id,
            type: "INITIAL",
            quantity: row.initialStock,
            note:
              "Stock inicial - Importación de catálogo",
          },
        });

        if (operationalType === "RETURNABLE") {
          await initializeReturnableInventory(
            tx,
            companyId,
            item.id,
            row.initialStock,
            "Stock inicial - Importación de catálogo"
          );
        }
      }

      created++;
    }

    return {
      total: rows.length,
      created,
      updated,
    };
  });
}

export async function deleteCatalogItem(
  companyId: string,
  itemId: string
) {
  const item = await prisma.catalogItem.findFirst({
    where: { id: itemId, companyId },
    select: {
      id: true,
      _count: {
        select: {
          stockMovements: true,
          packItems: true,
          quoteItems: true,
          operationItems: true,
          productReservations: true,
        },
      },
    },
  });

  if (!item) {
    throw new Error("Ítem no encontrado.");
  }

  const used = Object.values(item._count).some((count) => count > 0);

  if (used) {
    throw new Error(
      "No se puede eliminar este ítem porque posee movimientos de stock o ya fue utilizado en packs, presupuestos u operaciones. Podés desactivarlo para conservar el historial."
    );
  }

  return prisma.catalogItem.delete({
    where: { id: itemId, companyId },
  });
}
