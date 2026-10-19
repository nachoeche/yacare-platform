import { CatalogPageClient } from "@/components/catalog/catalog-page-client";
import {
  getCatalogItems,
  getCategories,
} from "@/modules/catalog/queries";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export default async function ProductsPage() {
  const { company } = await getActiveCompany();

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
  }));

  return (
    <CatalogPageClient
      companyName={company.name}
      initialItems={serializedItems}
      categories={categories}
    />
  );
}