import { getTenantContext } from "@/modules/companies/tenant-context";
import { configureIntegration, listIntegrations } from "@/modules/integration-center/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { tenant } = await getTenantContext();
  if (!tenant.permissions.includes("company.read")) return Response.json({ error: "Sin permiso." }, { status: 403, headers });
  return Response.json({ integrations: await listIntegrations(tenant.companyId, tenant.enabledModules) }, { headers });
}

export async function PATCH(request: Request) {
  const { tenant } = await getTenantContext();
  if (!tenant.permissions.includes("company.manage")) return Response.json({ error: "Sin permiso." }, { status: 403, headers });
  try {
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 8192) return Response.json({ error: "Solicitud demasiado grande." }, { status: 413, headers });
    const raw: unknown = await request.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Formato inválido.");
    const body = raw as Record<string, unknown>;
    if (Object.keys(body).some((key) => !["provider", "config", "enabled"].includes(key))) throw new Error("Campos no permitidos.");
    const saved = await configureIntegration({
      companyId: tenant.companyId, userId: tenant.userId, enabledModules: tenant.enabledModules,
      provider: body.provider, config: body.config, enabled: body.enabled,
    });
    return Response.json({ integration: saved }, { headers });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Configuración inválida." }, { status: 400, headers });
  }
}
