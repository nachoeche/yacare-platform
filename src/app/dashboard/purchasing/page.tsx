import { PurchasingClient } from "@/components/purchasing/purchasing-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listPurchaseOrders, purchasingOptions } from "@/modules/purchasing/service";
import { ServerListSearch } from "@/components/ui/server-list-search";
import { listSearch, listOption, queryString, type ListFilterInput } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";
import { ServerPagination } from "@/components/ui/server-pagination";
import { prisma } from "@/lib/prisma";

export default async function PurchasingPage({ searchParams }: { searchParams: Promise<ListFilterInput> }) {
  const filters = await searchParams;
  const page = parsePage(filters);
  const q = listSearch(filters);
  const statusInput = listOption(filters, "status");
  const status = "";

  const { company } = await getActiveCompany("purchasing.read");
  const [orders, options, total] = await Promise.all([
    listPurchaseOrders(company.id, page, q),
    purchasingOptions(company.id),
    prisma.purchaseOrder.count({ where: { companyId: company.id, ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" as const } }, { supplierNameSnapshot: { contains: q, mode: "insensitive" as const } }, { supplierTaxIdSnapshot: { contains: q, mode: "insensitive" as const } }] } : {}) } }),
  ]);

  return (
    <>
    <ServerListSearch path="/dashboard/purchasing" filters={filters}  />
    <PurchasingClient key={`${page}:${queryString(filters)}`}
      currentPage={page}
      initialOrders={JSON.parse(JSON.stringify(orders))}
      suppliers={JSON.parse(JSON.stringify(options.suppliers))}
      products={JSON.parse(JSON.stringify(options.products))}
    />
    <ServerPagination path="/dashboard/purchasing" page={page} total={total} query={queryString(filters)} />
    </>
  );
}
