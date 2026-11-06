import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { carrierOptions } from "@/modules/carriers/service";
export async function GET(){ try { const {company}=await getActiveCompany("carriers.read"); return NextResponse.json({carriers:await carrierOptions(company.id)});} catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Error"},{status: (e as { status?: number } | null | undefined)?.status ?? 400});}}
