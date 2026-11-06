import {
  getActiveTenant,
} from "@/modules/companies/get-active-company";
import {
  getClients,
} from "@/modules/clients/queries";

import {
  ClientsPageClient,
} from "@/components/clients/clients-page-client";

export default async function ClientsPage() {
  const { company, db } =
    await getActiveTenant("clients.read");

  const clients =
    await getClients(company.id, db);

  const serializedClients =
    clients.map((client) => ({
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
      createdAt:
        client.createdAt.toISOString(),
      updatedAt:
        client.updatedAt.toISOString(),
      canDelete:
        client._count.quotes === 0 &&
        client._count.operations === 0 &&
        client._count.payments === 0 &&
        client._count.guarantees === 0,
      deleteBlockedReason:
        client._count.quotes > 0 ||
        client._count.operations > 0 ||
        client._count.payments > 0 ||
        client._count.guarantees > 0
          ? "Este cliente ya tiene historial comercial, operativo o financiero."
          : null,
    }));

  return (
    <ClientsPageClient
      companyName={company.name}
      clients={serializedClients}
    />
  );
}