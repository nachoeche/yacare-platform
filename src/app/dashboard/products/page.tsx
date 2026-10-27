import { CatalogPageClient } from "@/components/catalog/catalog-page-client";
import {
  getCatalogItems,
  getCategories,
} from "@/modules/catalog/queries";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export default async function ProductsPage() {
  const { company } = await getActiveCompany("catalog.read");

  const [items, categories] = await Promise.all([
    getCatalogItems(company.id),
    getCategories(company.id),
  ]);

  const serializedItems = items.map((item) => ({
    ...item,
    cost: item.cost?.toString() ?? null,
    price: item.price?.toString() ?? null,
    minStock: item.minStock?.toString() ?? null,
    currentStock: item.currentStock.toString(),
    canDelete: Object.values(item._count).every((count) => count === 0),
    deleteBlockedReason: Object.values(item._count).some((count) => count > 0)
      ? "Este ítem posee movimientos o ya fue utilizado en packs, presupuestos u operaciones."
      : null,
  }));

  return (
    <CatalogPageClient
      companyName={company.name}
      initialItems={serializedItems}
      categories={categories}
    />
  );
}