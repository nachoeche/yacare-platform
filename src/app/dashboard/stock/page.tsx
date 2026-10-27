import { StockPageClient } from "@/components/stock/stock-page-client";
import { getCategories } from "@/modules/catalog/queries";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getStockManagementItems } from "@/modules/stock/queries";

export default async function StockPage() {
  const { company } = await getActiveCompany("inventory.read");

  const [items, categories] = await Promise.all([
    getStockManagementItems(company.id),
    getCategories(company.id),
  ]);

  return (
    <StockPageClient
      companyName={company.name}
      initialItems={items}
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
      }))}
    />
  );
}
