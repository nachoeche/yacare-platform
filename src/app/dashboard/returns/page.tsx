import { getActiveCompany } from "@/modules/companies/get-active-company";
import { ReturnsClient } from "@/components/returns/returns-client";

export default async function ReturnsPage() {
  await getActiveCompany("operations.read", "returns");
  return <ReturnsClient />;
}
