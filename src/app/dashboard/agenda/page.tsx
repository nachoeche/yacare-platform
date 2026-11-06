import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getOperationsAgendaOptions } from "@/modules/operations/agenda";
import { OperationsAgendaClient } from "@/components/operations-agenda/operations-agenda-client";

export default async function OperationsAgendaPage() {
  const { company } = await getActiveCompany("operations.read", "agenda");
  const options = await getOperationsAgendaOptions(company.id);

  return (
    <OperationsAgendaClient
      clients={options.clients}
      responsibleNames={options.responsibleNames}
    />
  );
}
