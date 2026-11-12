import { CustomDashboard, WidgetContent } from "@/components/dashboard/custom-dashboard";
import { MODULE_KEYS } from "@/modules/entitlements/catalog";
import { getTenantContext } from "@/modules/companies/tenant-context";
import { availableWidgets, type WidgetId } from "@/modules/custom-dashboard/catalog";
import { loadDashboardLayout } from "@/modules/custom-dashboard/preferences";
import { getWidgetData } from "@/modules/custom-dashboard/providers";
import { timeServerStep } from "@/lib/performance";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageLoading } from "@/components/ui/page-loading";

export const dynamic = "force-dynamic";

type Context = Awaited<ReturnType<typeof getTenantContext>>;
type Catalog = ReturnType<typeof availableWidgets>;

async function DashboardWidgetData({ id, companyId }: { id: WidgetId; companyId: string }) {
  // Access is checked against the server-side allowlist before this component is created.
  const result = await timeServerStep("dashboard.widget", id, () => getWidgetData(id, companyId)).catch(() => null);
  return <WidgetContent data={result} />;
}

async function DashboardWidgets({ session, tenant, access, catalog }: {
  session: Context["session"];
  tenant: Context["tenant"];
  access: { permissions: string[]; enabledModules: string[] };
  catalog: Catalog;
}) {
  const layout = await timeServerStep("dashboard", "layout", () => loadDashboardLayout(tenant.userId, tenant.companyId, access));
  const allowed = new Set<WidgetId>(catalog.map((item) => item.id));
  const placements = layout.filter((item) => allowed.has(item.id));
  // Independent Suspense boundaries stream fast widgets without waiting for slow providers.
  // Never send unauthorized widget identifiers to providers.
  const renderedWidgets: Partial<Record<WidgetId, ReactNode>> = {};
  for (const placement of placements) {
    renderedWidgets[placement.id] = (
      <Suspense key={placement.id} fallback={<div role="status" className="animate-pulse text-sm text-muted-foreground">Cargando indicador...</div>}>
        <DashboardWidgetData id={placement.id} companyId={tenant.companyId} />
      </Suspense>
    );
  }
  return <CustomDashboard
    initial={placements.map((placement) => ({ placement, data: null }))}
    renderedWidgets={renderedWidgets}
    catalog={catalog}
    firstName={session.user.name?.split(" ")[0] ?? "Usuario"}
    companyName={tenant.company.name}
    canCreateQuote={tenant.permissions.includes("quotes.create") && tenant.enabledModules.includes(MODULE_KEYS.QUOTES)}
  />;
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
