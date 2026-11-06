import type { TenantContext } from "@/modules/companies/tenant-context";
import { getResolvedVariant } from "@/modules/capabilities/resolver";
import { createModuleProviderRegistry } from "@/modules/providers/registry";
import type { ClientsModuleProvider } from "@/modules/clients/providers/types";

export const CLIENTS_PROVIDER_SLOT = "clients.provider" as const;

const registry = createModuleProviderRegistry<ClientsModuleProvider>({
  moduleKey: "clients",
  loaders: {
    standard: async () => {
      const module = await import("@/modules/clients/providers/standard/provider");
      return module.standardClientsProvider;
    },
    demo: async () => {
      const module = await import("@/modules/clients/providers/demo/provider");
      return module.demoClientsProvider;
    },
  },
});

export function getClientsProviderKey(tenant: TenantContext) {
  return getResolvedVariant(tenant.capabilities, CLIENTS_PROVIDER_SLOT);
}

export async function getClientsProvider(tenant: TenantContext): Promise<ClientsModuleProvider> {
  return registry.load(getClientsProviderKey(tenant));
}
