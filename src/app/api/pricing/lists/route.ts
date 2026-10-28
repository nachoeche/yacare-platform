import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createPriceList, listPriceLists } from "@/modules/pricing/service";
export async function GET(){ const {company}=await getActiveCompany("catalog.read"); return Response.json(await listPriceLists(company.id)); }
export async function POST(request:Request){ try { const {company}=await getActiveCompany("catalog.update"); const b=await request.json(); const item=await createPriceList({companyId:company.id,name:String(b.name??""),description:b.description,currency:b.currency,isDefault:Boolean(b.isDefault)}); return Response.json(item,{status:201}); } catch(e){ return Response.json({error:e instanceof Error?e.message:"No se pudo crear la lista."},{status:400}); } }
