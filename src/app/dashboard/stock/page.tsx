import { StockPageClient } from "@/components/stock/stock-page-client";
import { getCategories } from "@/modules/catalog/queries";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getStockManagementItems } from "@/modules/stock/queries";
import { ServerListSearch } from "@/components/ui/server-list-search";
import { listSearch, listOption, queryString, type ListFilterInput } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";
import { ServerPagination } from "@/components/ui/server-pagination";
import { prisma } from "@/lib/prisma";

export default async function StockPage({ searchParams }: { searchParams: Promise<ListFilterInput> }) {
  const filters = await searchParams;
  const page = parsePage(filters);
  const q = listSearch(filters);
  const category = listOption(filters,"category");
  const operationalInput = listOption(filters,"operational");
  const operational = ["CONSUMABLE","RETURNABLE"].includes(operationalInput) ? operationalInput : "";

  const { company } = await getActiveCompany("inventory.read");

  const [items, categories, total] = await Promise.all([
    getStockManagementItems(company.id, page, q, category, operational),
    getCategories(company.id),
    prisma.catalogItem.count({ where: { companyId: company.id, type: "PRODUCT" as const, trackStock: true, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { sku: { contains: q, mode: "insensitive" as const } }, { category: { name: { contains: q, mode: "insensitive" as const } } }] } : {}), ...(category ? { categoryId: category } : {}), ...(operational ? { operationalType: operational as import("@/generated/prisma/client").CatalogOperationalType } : {}) } }),
  ]);

  return (
    <>
    <ServerListSearch path="/dashboard/stock" filters={filters} choices={{category: categories.map(c=>({value:c.id,label:c.name})), operational:[{value:"CONSUMABLE",label:"Consumible"},{value:"RETURNABLE",label:"Retornable"}]}} />
    <StockPageClient key={`${page}:${queryString(filters)}`}
      companyName={company.name}
      initialItems={items}
      categories={categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
      }))}
    />
    <ServerPagination path="/dashboard/stock" page={page} total={total} query={queryString(filters)} />
    </>
  );
}
