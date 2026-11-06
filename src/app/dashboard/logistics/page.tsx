import { LogisticsPreparationClient } from "@/components/logistics/logistics-preparation-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listLogisticsOperations } from "@/modules/logistics/service";

export default async function LogisticsPage() {
  const { company } = await getActiveCompany("operations.read", "logistics");
  const operations = await listLogisticsOperations(company.id);
  return <LogisticsPreparationClient companyName={company.name} initialOperations={operations} />;
}
