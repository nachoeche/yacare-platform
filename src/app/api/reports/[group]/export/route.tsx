import { getActiveCompany } from "@/modules/companies/get-active-company";
import { buildReport, allowedReportingGroups } from "@/modules/reporting/service";
import { REPORT_GROUP_LABELS, REPORT_GROUPS, type ReportFormat, type ReportGroup } from "@/modules/reporting/types";
import { reportSheets, toCsv, toXlsx } from "@/modules/reporting/export";
import { renderReportingPdf } from "@/modules/reporting/pdf";

export const runtime = "nodejs";

function parseDate(value: string | null, end = false) {
  if (!value) return undefined;
  const date = new Date(`${value}T${end ? "23:59:59.999" : "00:00:00.000"}`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export async function GET(request: Request, { params }: { params: Promise<{ group: string }> }) {
  try {
    const { group: rawGroup } = await params;
    if (!REPORT_GROUPS.includes(rawGroup as ReportGroup)) return Response.json({ error: "Grupo de reporte inválido." }, { status: 404 });
    const group = rawGroup as ReportGroup;
    const { company, tenant } = await getActiveCompany("reporting.read");
    if (!allowedReportingGroups(tenant.permissions).includes(group)) return Response.json({ error: "No tenés permiso para consultar este grupo de reportes." }, { status: 403 });
    const url = new URL(request.url);
    const format = (url.searchParams.get("format") ?? "csv") as ReportFormat;
    if (!(["csv", "xlsx", "pdf"] as string[]).includes(format)) return Response.json({ error: "Formato inválido." }, { status: 400 });
    const from = parseDate(url.searchParams.get("from"));
    const to = parseDate(url.searchParams.get("to"), true);
    const data = await buildReport(group, company.id, tenant.permissions, { from, to });
    const sheets = reportSheets(group, data);
    const stamp = new Date().toISOString().slice(0, 10);
    const baseName = `yacare-${group}-${stamp}`;
    if (format === "csv") return new Response(toCsv(sheets), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${baseName}.csv"`, "Cache-Control": "private, no-store" } });
    if (format === "xlsx") return new Response(new Uint8Array(await toXlsx(sheets)), { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="${baseName}.xlsx"`, "Cache-Control": "private, no-store" } });
    const period = `${url.searchParams.get("from") ?? "inicio"} → ${url.searchParams.get("to") ?? "hoy"}`;
    const pdf = await renderReportingPdf({ companyName: company.name, title: `Reporte ${REPORT_GROUP_LABELS[group]}`, period, sheets });
    return new Response(new Uint8Array(pdf), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${baseName}.pdf"`, "Cache-Control": "private, no-store" } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo exportar el reporte." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
