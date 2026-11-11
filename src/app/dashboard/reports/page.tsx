import { ReportingClient } from "@/components/reporting/reporting-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { allowedReportingGroups, buildReport } from "@/modules/reporting/service";

function parseDate(value: string | string[] | undefined, end = false) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw) return undefined;
  const date = new Date(`${raw}T${end ? "23:59:59.999" : "00:00:00.000"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; group?: string }> }) {
  const startedAt = performance.now();
  const { company, tenant } = await getActiveCompany("reporting.read");
  const params = await searchParams;
  const from = parseDate(params.from);
  const to = parseDate(params.to, true);
  const groups = allowedReportingGroups(tenant.permissions);
  // Compute only the visible tab; the original version eagerly built every report,
  // including inventory and profitability, on every navigation.
  const selectedGroup = groups.find((group) => group === params.group) ?? groups[0];
  const reports = selectedGroup
    ? { [selectedGroup]: await buildReport(selectedGroup, company.id, tenant.permissions, { from, to }) }
    : {};
  if (process.env.YACARE_PERF_LOGS === "1") {
    console.info(`[PERF] reports groups=1/${groups.length} total=${(performance.now() - startedAt).toFixed(0)}ms`);
  }
  return <ReportingClient companyName={company.name} groups={groups} initialGroup={selectedGroup} reports={JSON.parse(JSON.stringify(reports))} initialFrom={params.from ?? ""} initialTo={params.to ?? ""} />;
}
