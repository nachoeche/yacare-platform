import type { ModuleKey } from "@/modules/entitlements/catalog";
import type { TenantContext } from "@/modules/companies/tenant-context";
import { getResolvedVariant } from "@/modules/capabilities/resolver";
import { getModuleProviderSlotKey } from "@/modules/providers/catalog";

/** Resolve the provider selected for any module in a tenant. */
export function getResolvedModuleProviderKey(tenant: TenantContext, moduleKey: ModuleKey): string {
  return getResolvedVariant(tenant.capabilities, getModuleProviderSlotKey(moduleKey));
}
