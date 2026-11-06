import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createCarrier, listCarriers } from "@/modules/carriers/service";
export async function GET(){ try { const {company}=await getActiveCompany("carriers.read"); return NextResponse.json({carriers:await listCarriers(company.id)});} catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Error"},{status: (e as { status?: number } | null | undefined)?.status ?? 400});}}
export async function POST(req:Request){ try { const {company}=await getActiveCompany("carriers.create"); const carrier=await createCarrier(company.id,await req.json()); return NextResponse.json({carrier},{status:201});} catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Error"},{status: (e as { status?: number } | null | undefined)?.status ?? 400});}}
