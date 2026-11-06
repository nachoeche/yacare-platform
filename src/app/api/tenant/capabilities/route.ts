import { getTenantContext } from "@/modules/companies/tenant-context";

export async function GET() {
  const { tenant } = await getTenantContext();
  return Response.json({
    companyId: tenant.companyId,
    enabledModules: tenant.enabledModules,
    variants: tenant.capabilities.variants,
    features: tenant.capabilities.features,
  });
}
