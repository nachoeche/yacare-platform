import { ClientsPageClient } from "@/components/clients/clients-page-client";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";
import {
  createClient,
  deleteClient,
  toggleClientStatus,
  updateClient,
} from "@/modules/clients/actions";
import { getClientById, getClients } from "@/modules/clients/queries";
import { ServerListSearch } from "@/components/ui/server-list-search";
import { ServerPagination } from "@/components/ui/server-pagination";
import type {
  ClientsModuleProvider,
  ClientsProviderContext,
} from "@/modules/clients/providers/types";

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

async function requireClient(clientId: string, context: ClientsProviderContext) {
  return getClientById(context.company.id, clientId, context.db);
}

export const standardClientsProvider: ClientsModuleProvider = {
  key: "standard",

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
      />
      <ServerPagination path="/dashboard/clients" page={page} total={total} query={new URLSearchParams(q ? {q} : {}).toString()} />
      </>
    );
  },

  async collectionGet(context) {
    const clients = await getClients(context.company.id, context.db);
    return Response.json(clients);
  },

  async collectionPost(request, context) {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return Response.json({ error: "El nombre del cliente es obligatorio." }, { status: 400 });
    }

    const client = await createClient(
      {
        companyId: context.company.id,
        name,
        legalName: typeof body.legalName === "string" ? body.legalName : undefined,
        taxId: typeof body.taxId === "string" ? body.taxId : undefined,
        email: typeof body.email === "string" ? body.email : undefined,
        phone: typeof body.phone === "string" ? body.phone : undefined,
        address: typeof body.address === "string" ? body.address : undefined,
        city: typeof body.city === "string" ? body.city : undefined,
        notes: typeof body.notes === "string" ? body.notes : undefined,
      },
      context.db
    );

    return Response.json(client, { status: 201 });
  },

  async itemGet(clientId, context) {
    const client = await requireClient(clientId, context);
    if (!client) {
      return Response.json({ error: "Cliente no encontrado." }, { status: 404 });
    }
    return Response.json(client);
  },

  async itemPut(request, clientId, context) {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";

    if (!name) {
      return Response.json({ error: "El nombre del cliente es obligatorio." }, { status: 400 });
    }

    const existingClient = await requireClient(clientId, context);
    if (!existingClient) {
      return Response.json({ error: "Cliente no encontrado." }, { status: 404 });
    }

    const client = await updateClient(
      {
        companyId: context.company.id,
        clientId,
        name,
        legalName: typeof body.legalName === "string" ? body.legalName : undefined,
        taxId: typeof body.taxId === "string" ? body.taxId : undefined,
        email: typeof body.email === "string" ? body.email : undefined,
        phone: typeof body.phone === "string" ? body.phone : undefined,
        address: typeof body.address === "string" ? body.address : undefined,
        city: typeof body.city === "string" ? body.city : undefined,
        notes: typeof body.notes === "string" ? body.notes : undefined,
        isActive: typeof body.isActive === "boolean" ? body.isActive : existingClient.isActive,
      },
      context.db
    );

    return Response.json(client);
  },

  async itemPatch(request, clientId, context) {
    const body = await request.json();
    if (typeof body.isActive !== "boolean") {
      return Response.json({ error: "El estado es inválido." }, { status: 400 });
    }

    const existingClient = await requireClient(clientId, context);
    if (!existingClient) {
      return Response.json({ error: "Cliente no encontrado." }, { status: 404 });
    }

    const client = await toggleClientStatus(
      context.company.id,
      clientId,
      body.isActive,
      context.db
    );

    return Response.json(client);
  },

  async itemDelete(clientId, context) {
    try {
      const before = await requireClient(clientId, context);
      await deleteClient(context.company.id, clientId, context.db);

      await recordAuditLogSafe({
        companyId: context.company.id,
        userId: context.userId,
        action: AUDIT_ACTIONS.DELETE,
        entityType: "Client",
        entityId: clientId,
        before: before
          ? { id: before.id, name: before.name, legalName: before.legalName }
          : undefined,
      });

      return Response.json({ success: true });
    } catch (error) {
      return Response.json(
        { error: error instanceof Error ? error.message : "No se pudo eliminar el cliente." },
        { status: 409 }
      );
    }
  },
};
