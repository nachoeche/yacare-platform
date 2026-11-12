import { timeServerStep } from "@/lib/performance";
import { ProfitabilityClient } from "@/components/profitability/profitability-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { buildProfitabilityReport } from "@/modules/profitability/service";

export default async function ProfitabilityPage() {
  const { company } = await getActiveCompany("profitability.read");
  const report = await timeServerStep("profitability.page", "report", () => buildProfitabilityReport(company.id));
  return <ProfitabilityClient report={JSON.parse(JSON.stringify(report))} />;
}
