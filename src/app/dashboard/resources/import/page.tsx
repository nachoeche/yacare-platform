import { ImportResourcesPage } from "@/components/resources/import-resources-page";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export default async function ResourcesImportPage() {
  const { company } = await getActiveCompany("resources.import");
  return <ImportResourcesPage companyName={company.name} />;
}
