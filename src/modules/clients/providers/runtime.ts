import { getActiveTenant } from "@/modules/companies/get-active-company";
import { MODULE_KEYS } from "@/modules/entitlements/catalog";
import type { PermissionKey } from "@/modules/rbac/permissions";
import { getClientsProvider } from "@/modules/clients/providers/registry";
import type { ClientsProviderContext } from "@/modules/clients/providers/types";

export async function getClientsProviderRuntime(permission: PermissionKey) {
  const active = await getActiveTenant(permission, MODULE_KEYS.CLIENTS);
  const provider = await getClientsProvider(active.tenant);

  const context: ClientsProviderContext = {
    tenant: active.tenant,
    company: active.tenant.company,
    db: active.db,
    userId: active.session.user.id,
  };

  return { provider, context };
}
