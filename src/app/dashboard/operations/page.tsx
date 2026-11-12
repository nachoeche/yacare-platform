import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getOperationListOptions,
  getOperations,
} from "@/modules/operations/queries";

import { OperationsClient } from "@/components/operations/operations-client";
import { getOperationTableColumns } from "@/modules/operations-table/preferences";
import { ServerListSearch } from "@/components/ui/server-list-search";
import { listSearch, listOption, queryString, type ListFilterInput } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";
import { ServerPagination } from "@/components/ui/server-pagination";
import { prisma } from "@/lib/prisma";

export default async function OperationsPage({ searchParams }: { searchParams: Promise<ListFilterInput> }) {
  const filters = await searchParams;
  const page = parsePage(filters);
  const q = listSearch(filters);
  const statusInput = listOption(filters, "status");
  const status = (["DRAFT", "PLANNED", "IN_PREPARATION", "IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(statusInput) ? statusInput : "");

  const { company, tenant, session } =
    await getActiveCompany("operations.read");

  const [
    operations,
    options,
    initialColumns,
    total,
  ] =
    await Promise.all([
      getOperations(company.id, page, q, status),

      getOperationListOptions(
        company.id
      ),
      getOperationTableColumns(session.user.id),
      prisma.operation.count({ where: { companyId: company.id, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { responsibleName: { contains: q, mode: "insensitive" as const } }, { location: { contains: q, mode: "insensitive" as const } }, { client: { name: { contains: q, mode: "insensitive" as const } } }] } : {}), ...(status ? { status: status as import("@/generated/prisma/client").OperationStatus } : {}) } }),
    ]);

  const serializedAcceptedQuotes = options.acceptedQuotes.map((quote) => ({
    id: quote.id,
    title: quote.title,
    client: { id: quote.client.id, name: quote.client.name },
  }));

  return (
    <>
    <ServerListSearch path="/dashboard/operations" filters={filters} choices={{status: ["DRAFT","PLANNED","IN_PREPARATION","IN_PROGRESS","COMPLETED","CANCELLED"].map(value=>({value,label:value}))}} />
    <OperationsClient key={`${page}:${queryString(filters)}`}
      operations={
        operations
      }
      clients={
        options.clients
      }
      acceptedQuotes={
        serializedAcceptedQuotes
      }
      initialColumns={initialColumns}
      canCreate={tenant.permissions.includes("operations.create")}
      canDelete={tenant.permissions.includes("operations.delete")}
    />
    <ServerPagination path="/dashboard/operations" page={page} total={total} query={queryString(filters)} />
    </>
  );
}