import { getActiveCompany } from "@/modules/companies/get-active-company";
import { entityPermission, parseEntityType, removeDocument, validateDocumentEntity } from "@/modules/documents/service";
import { requirePermission } from "@/modules/rbac/authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, context: Context) {
  try {
    const { company } = await getActiveCompany("documents.manage");
    const url = new URL(request.url);
    const entityType = parseEntityType(url.searchParams.get("entityType"));
    const entityId = url.searchParams.get("entityId")?.trim() ?? "";
    await requirePermission(entityPermission(entityType, "manage"));
    await validateDocumentEntity(company.id, entityType, entityId);
    const { id } = await context.params;
    await removeDocument(company.id, entityType, entityId, id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar el documento." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
