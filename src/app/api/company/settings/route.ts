import { getActiveCompany } from "@/modules/companies/get-active-company";
import { readCompanySettings, updateCompanySettings } from "@/modules/company-settings/service";
export const runtime = "nodejs";
export async function GET() {
  try { const { company } = await getActiveCompany("company.read"); return Response.json(await readCompanySettings(company.id), { headers: { "Cache-Control": "private, no-store" } }); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Error de acceso" }, { status: (e as {status?:number})?.status ?? 400 }); }
}
export async function PATCH(request: Request) {
  try { const { company, session } = await getActiveCompany("company.manage"); const body = await request.json(); return Response.json(await updateCompanySettings(company.id, session.user.id, body)); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "No se pudo actualizar la empresa." }, { status: (e as {status?:number})?.status ?? 400 }); }
}
