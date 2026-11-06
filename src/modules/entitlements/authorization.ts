import type { TenantContext } from "@/modules/companies/tenant-context";
import { getTenantContext } from "@/modules/companies/tenant-context";
import type { ModuleKey } from "@/modules/entitlements/catalog";

export class ModuleAccessError extends Error {
  status = 403;
  code = "MODULE_NOT_ENABLED";

  constructor(public readonly moduleKey: ModuleKey) {
    super(`El módulo '${moduleKey}' no está habilitado para esta empresa.`);
    this.name = "ModuleAccessError";
  }
}

export function hasModule(enabledModules: readonly string[], moduleKey: ModuleKey) {
  return enabledModules.includes(moduleKey);
}

export function assertModule(tenant: TenantContext, moduleKey: ModuleKey) {
  if (!hasModule(tenant.enabledModules, moduleKey)) {
    throw new ModuleAccessError(moduleKey);
  }
}

export async function requireModule(moduleKey: ModuleKey) {
  const context = await getTenantContext();
  assertModule(context.tenant, moduleKey);
  return context;
}
