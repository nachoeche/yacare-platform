import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getOperationBuilderOptions,
  getOperations,
} from "@/modules/operations/queries";

import {
  OperationsClient,
} from "@/components/operations/operations-client";

export default async function OperationsPage() {
  const { company } =
    await getActiveCompany("operations.read");

  const [
    operations,
    options,
  ] =
    await Promise.all([
      getOperations(
        company.id
      ),

      getOperationBuilderOptions(
        company.id
      ),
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
    />
  );
}