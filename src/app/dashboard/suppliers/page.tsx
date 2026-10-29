import { SuppliersClient } from "@/components/suppliers/suppliers-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listSuppliers } from "@/modules/suppliers/service";

export default async function SuppliersPage() {
  const { company } = await getActiveCompany("suppliers.read");
  const suppliers = await listSuppliers(company.id);
  return <SuppliersClient initialSuppliers={JSON.parse(JSON.stringify(suppliers))} />;
}
