import { PricingPageClient } from "@/components/pricing/pricing-page-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { prisma } from "@/lib/prisma";
import { listPriceLists } from "@/modules/pricing/service";
export default async function PricingPage(){const {company,tenant}=await getActiveCompany("pricing.read", "pricing");const [lists,catalogItems,resources]=await Promise.all([listPriceLists(company.id),prisma.catalogItem.findMany({where:{companyId:company.id,isActive:true},select:{id:true,name:true,type:true},orderBy:{name:"asc"}}),prisma.resource.findMany({where:{companyId:company.id,isActive:true},select:{id:true,name:true},orderBy:{name:"asc"}})]);return <PricingPageClient companyName={company.name} initialLists={JSON.parse(JSON.stringify(lists))} catalogItems={catalogItems} resources={resources} canManage={tenant.permissions.includes("pricing.manage")}/>}
