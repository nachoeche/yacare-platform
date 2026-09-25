import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  getOperationBuilderOptions,
  getOperations,
} from "@/modules/operations/queries";

import { OperationsClient } from "@/components/operations/operations-client";

export default async function OperationsPage() {
  const { company } =
    await getActiveCompany();

  const [
    operations,
    options,
  ] =
    await Promise.all([
      getOperations(company.id),
      getOperationBuilderOptions(
        company.id
      ),
    ]);

  return (
    <OperationsClient
      operations={operations}
      clients={options.clients}
      acceptedQuotes={
        options.acceptedQuotes
      }
    />
  );
}