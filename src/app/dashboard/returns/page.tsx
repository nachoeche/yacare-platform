import { getActiveCompany } from "@/modules/companies/get-active-company";
import { ReturnsClient } from "@/components/returns/returns-client";

export default async function ReturnsPage() {
  const { tenant } = await getActiveCompany("returns.read", "returns");
  return <ReturnsClient canRegister={tenant.permissions.includes("returns.register")} canManage={tenant.permissions.includes("returns.manage")} />;
}
