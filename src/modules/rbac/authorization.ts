import { getTenantContext, type TenantContext } from "@/modules/companies/tenant-context";
import type { PermissionKey } from "@/modules/rbac/permissions";

export class AuthorizationError extends Error {
  status = 403;

  constructor(permission: string) {
    super(`No tenés permiso para ejecutar esta acción (${permission}).`);
    this.name = "AuthorizationError";
  }
}

export async function requirePermission(permission: PermissionKey) {
  const context = await getTenantContext();

  if (!context.tenant.permissions.includes(permission)) {
    throw new AuthorizationError(permission);
  }

  return context as typeof context & { tenant: TenantContext };
}

export function hasPermission(permissions: readonly string[], permission: PermissionKey) {
  return permissions.includes(permission);
}
