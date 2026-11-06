import { getTenantContext, type TenantContext } from "@/modules/companies/tenant-context";
import { assertModule } from "@/modules/entitlements/authorization";
import type { ModuleKey } from "@/modules/entitlements/catalog";
import { moduleForPermission } from "@/modules/entitlements/permission-map";
import type { PermissionKey } from "@/modules/rbac/permissions";

export class AuthorizationError extends Error {
  status = 403;

  constructor(permission: string) {
    super(`No tenés permiso para ejecutar esta acción (${permission}).`);
    this.name = "AuthorizationError";
  }
}

export { moduleForPermission };

export async function requirePermission(permission: PermissionKey, moduleKey?: ModuleKey) {
  const context = await getTenantContext();
  const effectiveModule = moduleKey ?? moduleForPermission(permission);

  if (effectiveModule) {
    assertModule(context.tenant, effectiveModule);
  }

  if (!context.tenant.permissions.includes(permission)) {
    throw new AuthorizationError(permission);
  }

  return context as typeof context & { tenant: TenantContext };
}

export function hasPermission(permissions: readonly string[], permission: PermissionKey) {
  return permissions.includes(permission);
}
