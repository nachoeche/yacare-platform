import { ClientsPageClient } from "@/components/clients/clients-page-client";
import { getClients } from "@/modules/clients/queries";
import { ServerListSearch } from "@/components/ui/server-list-search";
import { ServerPagination } from "@/components/ui/server-pagination";
import { standardClientsProvider } from "@/modules/clients/providers/standard/provider";
import type { ClientsModuleProvider } from "@/modules/clients/providers/types";

function serializeClientForList(client: Awaited<ReturnType<typeof getClients>>[number]) {
  return {
    id: client.id,
    name: client.name,
    legalName: client.legalName,
    taxId: client.taxId,
    email: client.email,
    phone: client.phone,
    address: client.address,
    city: client.city,
    notes: client.notes,
    isActive: client.isActive,
    createdAt: client.createdAt.toISOString(),
    updatedAt: client.updatedAt.toISOString(),
    canDelete:
      client._count.quotes === 0 &&
      client._count.operations === 0 &&
      client._count.payments === 0 &&
      client._count.guarantees === 0 &&
      client._count.invoices === 0 &&
      client._count.accountEntries === 0,
    deleteBlockedReason:
      client._count.quotes > 0 ||
      client._count.operations > 0 ||
      client._count.payments > 0 ||
      client._count.guarantees > 0 ||
      client._count.invoices > 0 ||
      client._count.accountEntries > 0
        ? "Este cliente ya tiene historial comercial, operativo o financiero."
        : null,
  };
}

export const demoClientsProvider: ClientsModuleProvider = {
  ...standardClientsProvider,
  key: "demo",

  async renderPage(context, page = 1, q = "") {
    const [clients, total] = await Promise.all([
      getClients(context.company.id, context.db, page, q),
      context.db.client.count({ where: { companyId: context.company.id, ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" as const } }, { legalName: { contains: q, mode: "insensitive" as const } }, { taxId: { contains: q, mode: "insensitive" as const } }, { email: { contains: q, mode: "insensitive" as const } }, { phone: { contains: q, mode: "insensitive" as const } }] } : {}) } }),
    ]);

    return (
      <>
      <ServerListSearch path="/dashboard/clients" filters={{q}} />
      <ClientsPageClient key={`${page}:${q}`} serverSearch

        companyName={context.company.name}
        clients={clients.map(serializeClientForList)}
        title="Clientes - Variante Demo"
        primaryColumnLabel="Cliente / Razón social"
      />
      <ServerPagination path="/dashboard/clients" page={page} total={total} query={new URLSearchParams(q ? {q} : {}).toString()} />
      </>
    );
  },
};
