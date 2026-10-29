import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createVehicle, deleteCarrier, deleteVehicle, updateCarrier } from "@/modules/carriers/service";
type C={params:Promise<{id:string}>};
export async function PUT(req:Request,c:C){try{const {id}=await c.params;const {company}=await getActiveCompany("carriers.update");return NextResponse.json({carrier:await updateCarrier(company.id,id,await req.json())});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Error"},{status:400});}}
export async function POST(req:Request,c:C){try{const {id}=await c.params;const {company}=await getActiveCompany("carriers.create");const body=await req.json();return NextResponse.json({vehicle:await createVehicle(company.id,id,body)},{status:201});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Error"},{status:400});}}
export async function DELETE(req:Request,c:C){try{const {id}=await c.params;const {company}=await getActiveCompany("carriers.delete");const url=new URL(req.url);const vehicleId=url.searchParams.get("vehicleId"); if(vehicleId) await deleteVehicle(company.id,vehicleId); else await deleteCarrier(company.id,id); return NextResponse.json({ok:true});}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Error"},{status:400});}}
