import { ReportingClient } from "@/components/reporting/reporting-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { allowedReportingGroups, buildReport } from "@/modules/reporting/service";

function parseDate(value: string | string[] | undefined, end = false) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  const date = new Date(`${raw}T${end ? "23:59:59.999" : "00:00:00.000"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const { company, tenant } = await getActiveCompany("reporting.read");
  const params = await searchParams;
  const from = parseDate(params.from);
  const to = parseDate(params.to, true);
  const groups = allowedReportingGroups(tenant.permissions);
  const reports = Object.fromEntries(await Promise.all(groups.map(async (group) => [group, await buildReport(group, company.id, tenant.permissions, { from, to })])));
  return <ReportingClient companyName={company.name} groups={groups} reports={JSON.parse(JSON.stringify(reports))} initialFrom={params.from ?? ""} initialTo={params.to ?? ""} />;
}
