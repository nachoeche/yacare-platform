import { getActiveCompany } from "@/modules/companies/get-active-company";
import { listCarriers } from "@/modules/carriers/service";
import { CarriersClient } from "@/components/carriers/carriers-client";
export default async function Page(){const {company}=await getActiveCompany("carriers.read"); const carriers=await listCarriers(company.id); return <CarriersClient initialCarriers={JSON.parse(JSON.stringify(carriers))}/>;}
