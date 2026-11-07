import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listIntegrations } from "@/modules/integration-center/service";
import { IntegrationCenterClient } from "@/components/integration-center/integration-center-client";

export const dynamic = "force-dynamic";

export default async function IntegrationsPage() {
  const { tenant } = await getActiveCompany("company.read");
  const initial = await listIntegrations(tenant.companyId, tenant.enabledModules);
  return <IntegrationCenterClient initial={initial} canManage={tenant.permissions.includes("company.manage")} canManageSecrets={tenant.permissions.includes("integrations.secrets.manage")} />;
}
