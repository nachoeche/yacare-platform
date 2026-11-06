import { getTenantContext } from "@/modules/companies/tenant-context";
import type { ModuleKey } from "@/modules/entitlements/catalog";
import { requirePermission } from "@/modules/rbac/authorization";
import type { PermissionKey } from "@/modules/rbac/permissions";
import { getTenantDb } from "@/modules/tenancy/tenant-db";

export async function getActiveCompany(permission?: PermissionKey, moduleKey?: ModuleKey) {
  const { session, membership, tenant } = permission
    ? await requirePermission(permission, moduleKey)
    : await getTenantContext();

  return {
    session,
    company: tenant.company,
    membership,
    tenant,
  };
}

/**
 * Business-data variant of getActiveCompany.
 * Control-plane modules (memberships, RBAC, tenant registry) should keep using
 * getActiveCompany so they remain available even if a tenant database is down.
 */
export async function getActiveTenant(permission?: PermissionKey, moduleKey?: ModuleKey) {
  const context = await getActiveCompany(permission, moduleKey);
  const db = await getTenantDb(context.tenant);

  return { ...context, db };
}
