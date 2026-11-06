import { apiErrorResponse } from "@/lib/api-error";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createPriceList, listPriceLists } from "@/modules/pricing/service";
export async function GET(){ try { const {company}=await getActiveCompany("catalog.read", "pricing"); return Response.json(await listPriceLists(company.id)); } catch (error) { return apiErrorResponse(error, "No se pudieron obtener las listas de precios.", 400); } }
export async function POST(request:Request){ try { const {company}=await getActiveCompany("catalog.update", "pricing"); const b=await request.json(); const item=await createPriceList({companyId:company.id,name:String(b.name??""),description:b.description,currency:b.currency,isDefault:Boolean(b.isDefault)}); return Response.json(item,{status:201}); } catch(e){ return Response.json({error:e instanceof Error?e.message:"No se pudo crear la lista."},{status: (e as { status?: number } | null | undefined)?.status ?? 400}); } }
