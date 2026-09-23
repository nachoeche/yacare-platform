import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";
import {
  getClients,
} from "@/modules/clients/queries";

import {
  ClientsPageClient,
} from "@/components/clients/clients-page-client";

export default async function ClientsPage() {
  const { company } =
    await getActiveCompany();

  const clients =
    await getClients(company.id);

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
    }));

  return (
    <ClientsPageClient
      companyName={company.name}
      clients={serializedClients}
    />
  );
}