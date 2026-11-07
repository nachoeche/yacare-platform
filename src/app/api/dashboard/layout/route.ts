import { getTenantContext } from "@/modules/companies/tenant-context";
import { availableWidgets } from "@/modules/custom-dashboard/catalog";
import { loadDashboardLayout, saveDashboardLayout } from "@/modules/custom-dashboard/preferences";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { tenant } = await getTenantContext();
  if (!tenant.permissions.includes("dashboard.read")) return Response.json({ error: "Sin permiso." }, { status: 403, headers });
  const access = { permissions: tenant.permissions, enabledModules: tenant.enabledModules };
  return Response.json({ widgets: await loadDashboardLayout(tenant.userId, tenant.companyId, access), catalog: availableWidgets(access) }, { headers });
}

export async function PATCH(request: Request) {
  const { tenant } = await getTenantContext();
  if (!tenant.permissions.includes("dashboard.read")) return Response.json({ error: "Sin permiso." }, { status: 403, headers });
  try {
    if (Number(request.headers.get("content-length") ?? 0) > 8192) return Response.json({ error: "Solicitud demasiado grande." }, { status: 413, headers });
    const payload: unknown = await request.json();
    if (!payload || Array.isArray(payload) || typeof payload !== "object") throw new Error("Configuración inválida.");
    const body = payload as Record<string, unknown>;
    if (Object.keys(body).length !== 1 || !("widgets" in body)) throw new Error("Configuración inválida.");
    const access = { permissions: tenant.permissions, enabledModules: tenant.enabledModules };
    const widgets = await saveDashboardLayout(tenant.userId, tenant.companyId, body.widgets, access);
    return Response.json({ widgets }, { headers });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Error de validación." }, { status: 400, headers });
  }
}
