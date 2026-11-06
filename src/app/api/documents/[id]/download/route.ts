import { getActiveCompany } from "@/modules/companies/get-active-company";
import { entityPermission, getDocumentForDownload, parseEntityType, validateDocumentEntity } from "@/modules/documents/service";
import { requirePermission } from "@/modules/rbac/authorization";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

function contentDisposition(name: string) {
  const safe = name.replace(/[\r\n"]/g, "_");
  return `attachment; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export async function GET(request: Request, context: Context) {
  try {
    const { company } = await getActiveCompany("documents.read");
    const url = new URL(request.url);
    const entityType = parseEntityType(url.searchParams.get("entityType"));
    const entityId = url.searchParams.get("entityId")?.trim() ?? "";
    await requirePermission(entityPermission(entityType, "read"));
    await validateDocumentEntity(company.id, entityType, entityId);
    const { id } = await context.params;
    const { document, bytes } = await getDocumentForDownload(company.id, entityType, entityId, id);
    return new Response(bytes, {
      headers: {
        "Content-Type": document.mimeType || "application/octet-stream",
        "Content-Length": String(document.size),
        "Content-Disposition": contentDisposition(document.originalName),
        "Cache-Control": "private, no-store, max-age=0",
        "Pragma": "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo descargar el documento." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400, headers: { "Cache-Control": "no-store" } });
  }
}
