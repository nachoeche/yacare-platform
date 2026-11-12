import { timeServerStep } from "@/lib/performance";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { prisma } from "@/lib/prisma";
import { configureIntegration } from "@/modules/integration-center/service";
import { parseSettings, syncRates } from "@/modules/exchange-rate-providers/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  try {
    const { company } = await timeServerStep("exchange-rates.automation", "authorization", () => getActiveCompany("currencies.read", "currencies"));
    const integration = await timeServerStep("exchange-rates.automation", "query", () => prisma.integration.findUnique({ where: { companyId_provider: { companyId: company.id, provider: "exchange_rates" } } }));
    return Response.json({ settings: parseSettings(integration?.config), status: integration?.status ?? "DISABLED", lastSyncAt: integration?.lastSyncAt, lastError: integration?.lastError && !/(token|secret|password|authorization|bearer|credential|api.?key)/i.test(integration.lastError) ? integration.lastError.slice(0, 160) : integration?.lastError ? "Error del proveedor (detalles reservados)." : null }, { headers });
  } catch { return Response.json({ error: "No se pudo cargar la automatización." }, { status: 400, headers }); }
}

export async function PATCH(request: Request) {
  try {
    const { company, tenant, session } = await getActiveCompany("currencies.manage", "currencies");
    const body = await request.json() as Record<string, unknown>;
    if (!body || Object.keys(body).some((k) => !["source", "automatic", "frequency", "currencies", "enabled"].includes(k))) throw new Error("Configuración inválida.");
    const parsed = parseSettings(body);
    if (typeof body.enabled !== "boolean" || typeof body.automatic !== "boolean") throw new Error("Estado inválido.");
    await configureIntegration({ companyId: company.id, userId: session.user.id, enabledModules: tenant.enabledModules, provider: "exchange_rates", enabled: body.enabled, config: { source: parsed.source, automatic: parsed.automatic, frequency: parsed.frequency, currencies: parsed.currencies.join(",") } });
    return Response.json({ ok: true }, { headers });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Configuración inválida." }, { status: 400, headers }); }
}

export async function POST() {
  try {
    const { company, session } = await getActiveCompany("currencies.manage", "currencies");
    const result = await syncRates(company.id, "manual", session.user.id);
    return Response.json({ result }, { headers });
  } catch (error) { return Response.json({ error: error instanceof Error ? error.message : "No se pudo sincronizar." }, { status: 400, headers }); }
}
