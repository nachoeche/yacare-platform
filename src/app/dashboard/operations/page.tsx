import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getOperationBuilderOptions,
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

      getOperationBuilderOptions(
        company.id
      ),
      getOperationTableColumns(session.user.id),
    ]);

  const serializedAcceptedQuotes =
    options.acceptedQuotes.map(
      (quote) => ({
        id:
          quote.id,

        title:
          quote.title,

        description:
          quote.description,

        clientId:
          quote.clientId,

        finalPrice:
          quote.finalPrice !== null
            ? Number(
                quote.finalPrice
              )
            : null,

        client: {
          id:
            quote.client.id,

          name:
            quote.client.name,
        },
      })
    );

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