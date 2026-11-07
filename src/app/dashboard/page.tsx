import { CustomDashboard } from "@/components/dashboard/custom-dashboard";
import { MODULE_KEYS } from "@/modules/entitlements/catalog";
import { getTenantContext } from "@/modules/companies/tenant-context";
import { availableWidgets, type WidgetId } from "@/modules/custom-dashboard/catalog";
import { loadDashboardLayout } from "@/modules/custom-dashboard/preferences";
import { getWidgetData } from "@/modules/custom-dashboard/providers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { session, tenant } = await getTenantContext();
  if (!tenant.permissions.includes("dashboard.read")) redirect("/dashboard/profile");
  const access = { permissions: tenant.permissions, enabledModules: tenant.enabledModules };
  const catalog = availableWidgets(access);
  const layout = await loadDashboardLayout(tenant.userId, tenant.companyId, access);
  // Authorization is enforced before calling any data provider, not just in the client UI.
  const allowed = new Set<WidgetId>(catalog.map((widget) => widget.id));
  const widgets = await Promise.all(layout.filter((item) => allowed.has(item.id)).map(async (placement) => ({ placement, data: await getWidgetData(placement.id, tenant.companyId).catch(() => null) })));
  return <CustomDashboard initial={widgets} catalog={catalog} firstName={session.user.name?.split(" ")[0] ?? "Usuario"} companyName={tenant.company.name} canCreateQuote={tenant.permissions.includes("quotes.create") && tenant.enabledModules.includes(MODULE_KEYS.QUOTES)} />;
}
