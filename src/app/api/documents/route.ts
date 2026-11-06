import { getActiveCompany } from "@/modules/companies/get-active-company";
import { createDocument, entityPermission, listDocuments, parseEntityType } from "@/modules/documents/service";
import { requirePermission } from "@/modules/rbac/authorization";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { company } = await getActiveCompany("documents.read");
    const url = new URL(request.url);
    const entityType = parseEntityType(url.searchParams.get("entityType"));
    const entityId = url.searchParams.get("entityId")?.trim() ?? "";
    await requirePermission(entityPermission(entityType, "read"));
    return Response.json({ documents: await listDocuments(company.id, entityType, entityId) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudieron consultar los documentos." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}

export async function POST(request: Request) {
  try {
    const { company, session } = await getActiveCompany("documents.manage");
    const formData = await request.formData();
    const entityType = parseEntityType(formData.get("entityType"));
    const entityId = String(formData.get("entityId") ?? "").trim();
    const file = formData.get("file");
    if (!(file instanceof File)) throw new Error("El archivo es obligatorio.");
    await requirePermission(entityPermission(entityType, "manage"));
    const document = await createDocument({ companyId: company.id, entityType, entityId, uploadedBy: session.user.id, file });
    return Response.json(document, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo guardar el documento." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
