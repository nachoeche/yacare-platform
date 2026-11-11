import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getOperationListOptions,
  getOperations,
} from "@/modules/operations/queries";

import { OperationsClient } from "@/components/operations/operations-client";
import { getOperationTableColumns } from "@/modules/operations-table/preferences";

export default async function OperationsPage() {
  const { company, tenant, session } =
    await getActiveCompany("operations.read");

  const [
    operations,
    options,
    initialColumns,
  ] =
    await Promise.all([
      getOperations(
        company.id
      ),

      getOperationListOptions(
        company.id
      ),
      getOperationTableColumns(session.user.id),
    ]);

  const serializedAcceptedQuotes = options.acceptedQuotes.map((quote) => ({
    id: quote.id,
    title: quote.title,
    client: { id: quote.client.id, name: quote.client.name },
  }));

  return (
    <OperationsClient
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
  );
}