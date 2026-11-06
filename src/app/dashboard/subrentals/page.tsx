import { SubrentalsPageClient } from "@/components/subrentals/subrentals-page-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import {
  getSubrentalOptions,
  listSubrentals,
} from "@/modules/subrentals/service";

export default async function SubrentalsPage() {
  const { company, tenant } = await getActiveCompany("subrentals.read", "subrentals");

  const [subrentals, options] = await Promise.all([
    listSubrentals(company.id),
    getSubrentalOptions(company.id),
  ]);

  return (
    <SubrentalsPageClient
      companyName={company.name}
      initialSubrentals={subrentals}
      products={options.products}
      operations={options.operations}
      suppliers={options.suppliers}
      canManage={tenant.permissions.includes("subrentals.manage")}
    />
  );
}
