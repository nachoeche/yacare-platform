import { ImportCatalogPage } from "@/components/catalog/import-catalog-page";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export default async function ImportProductsPage() {
  const { company } = await getActiveCompany("catalog.import");

  return (
    <ImportCatalogPage companyName={company.name} />
  );
}