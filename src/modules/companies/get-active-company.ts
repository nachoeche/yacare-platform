import { getTenantContext } from "@/modules/companies/tenant-context";

export async function getActiveCompany() {
  const { session, membership, tenant } = await getTenantContext();

  return {
    session,
    company: tenant.company,
    membership,
    tenant,
  };
}
