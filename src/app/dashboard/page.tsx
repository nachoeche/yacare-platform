import { CustomDashboard } from "@/components/dashboard/custom-dashboard";
import { MODULE_KEYS } from "@/modules/entitlements/catalog";
import { getTenantContext } from "@/modules/companies/tenant-context";
import { availableWidgets, type WidgetId } from "@/modules/custom-dashboard/catalog";
import { loadDashboardLayout } from "@/modules/custom-dashboard/preferences";
import { getWidgetData } from "@/modules/custom-dashboard/providers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";

async function DashboardWidgets({ session, tenant, access, catalog }: {
  session: Awaited<ReturnType<typeof getTenantContext>>["session"];
  tenant: Awaited<ReturnType<typeof getTenantContext>>["tenant"];
  access: { permissions: string[]; enabledModules: string[] };
  catalog: ReturnType<typeof availableWidgets>;
}) {
  const layout = await loadDashboardLayout(tenant.userId, tenant.companyId, access);
  // Authorized widget allowlist is evaluated server-side, before any provider loads.
  const allowed = new Set<WidgetId>(catalog.map((widget) => widget.id));
  const widgets = await Promise.all(layout.filter((item) => allowed.has(item.id)).map(async (placement) => ({ placement, data: await getWidgetData(placement.id, tenant.companyId).catch(() => null) })));
  return <CustomDashboard initial={widgets} catalog={catalog} firstName={session.user.name?.split(" ")[0] ?? "Usuario"} companyName={tenant.company.name} canCreateQuote={tenant.permissions.includes("quotes.create") && tenant.enabledModules.includes(MODULE_KEYS.QUOTES)} />;
}

export default async function DashboardPage() {
  const { session, tenant } = await getTenantContext();
  if (!tenant.permissions.includes("dashboard.read")) redirect("/dashboard/profile");
  const access = { permissions: tenant.permissions, enabledModules: tenant.enabledModules };
  const catalog = availableWidgets(access);
  return <Suspense fallback={<PageLoading title="Inicio" variant="dashboard" />}>
    <DashboardWidgets session={session} tenant={tenant} access={access} catalog={catalog} />
  </Suspense>;
}
