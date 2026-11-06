import { getActiveCompany } from "@/modules/companies/get-active-company";
import { readCompanyLogo, updateCompanyLogo } from "@/modules/company-settings/service";
export const runtime = "nodejs";
export async function GET() {
  try { const { company } = await getActiveCompany("company.read"); const logo = await readCompanyLogo(company.id); if (!logo) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } }); return new Response(new Uint8Array(logo.bytes), { headers: { "Content-Type": logo.mimeType, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } }); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Error" }, { status: (e as {status?:number})?.status ?? 400 }); }
}
export async function POST(request: Request) {
  try { const { company, session } = await getActiveCompany("company.manage"); const form = await request.formData(); const file = form.get("file"); if (!(file instanceof File)) throw new Error("Seleccioná un logo válido."); return Response.json(await updateCompanyLogo(company.id, session.user.id, file)); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Error" }, { status: (e as {status?:number})?.status ?? 400 }); }
}
export async function DELETE() {
  try { const { company, session } = await getActiveCompany("company.manage"); return Response.json(await updateCompanyLogo(company.id, session.user.id, null)); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Error" }, { status: (e as {status?:number})?.status ?? 400 }); }
}
