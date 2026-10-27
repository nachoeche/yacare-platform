import { getTenantContext } from "@/modules/companies/tenant-context";
import { requirePermission } from "@/modules/rbac/authorization";
import type { PermissionKey } from "@/modules/rbac/permissions";

export async function getActiveCompany(permission?: PermissionKey) {
  const { session, membership, tenant } = permission
    ? await requirePermission(permission)
    : await getTenantContext();

  return {
    session,
    company: tenant.company,
    membership,
    tenant,
  };
}
