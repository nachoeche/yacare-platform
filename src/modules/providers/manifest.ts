import { ALL_MODULE_KEYS, type ModuleKey } from "@/modules/entitlements/catalog";

export type ModuleProviderManifestEntry = {
  moduleKey: ModuleKey;
  providers: readonly string[];
};

/**
 * Global provider metadata.
 *
 * Every module always has a safe `standard` provider. Module-specific registries
 * may add custom provider keys when a real implementation is introduced.
 */
export const MODULE_PROVIDER_MANIFEST: readonly ModuleProviderManifestEntry[] = ALL_MODULE_KEYS.map(
  (moduleKey) => ({
    moduleKey,
    providers: moduleKey === "clients" ? (["standard", "demo"] as const) : (["standard"] as const),
  })
);

const manifestByModule = new Map(MODULE_PROVIDER_MANIFEST.map((entry) => [entry.moduleKey, entry]));

export function getRegisteredProviderKeys(moduleKey: ModuleKey): readonly string[] {
  return manifestByModule.get(moduleKey)?.providers ?? ["standard"];
}

export function isRegisteredModuleProvider(moduleKey: ModuleKey, providerKey: string) {
  return getRegisteredProviderKeys(moduleKey).includes(providerKey);
}
