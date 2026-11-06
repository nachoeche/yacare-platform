import { resolveDocumentBranding } from "@/modules/company-settings/branding";
import { renderToBuffer } from "@react-pdf/renderer";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getDeliveryNote } from "@/modules/delivery-notes/service";
import { DeliveryNotePdfDocument } from "@/components/delivery-notes/delivery-note-pdf-document";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const { id } = await context.params;
    const { company } = await getActiveCompany("delivery_notes.read", "delivery_notes");
    const note = await getDeliveryNote(company.id, id);
    const branding = await resolveDocumentBranding(company.id, "DELIVERY_NOTE", note.id);
    const buffer = await renderToBuffer(
      <DeliveryNotePdfDocument
        companyName={branding.name}
        companyLogo={branding.logoDataUri}
        note={{
          number: note.number,
          status: note.status,
          issuedAt: note.issuedAt.toISOString(),
          carrierName: note.carrierName,
          notes: note.notes,
          operationName: note.operation.name,
          clientName: note.operation.client?.name ?? null,
          clientAddress: note.operation.client?.address ?? null,
          clientCity: note.operation.client?.city ?? null,
          location: note.operation.location,
          startsAt: note.operation.startsAt?.toISOString() ?? null,
          responsibleName: note.delivery?.responsibleName ?? null,
          deliveredAt: note.delivery?.deliveredAt.toISOString() ?? null,
        }}
        items={note.items.map((item) => ({
          nameSnapshot: item.nameSnapshot,
          unitSnapshot: item.unitSnapshot,
          quantity: Number(item.quantity),
          deliveredQuantity: Number(item.deliveredQuantity),
        }))}
      />
    );
    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="remito-${note.number}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo generar el PDF del remito." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
