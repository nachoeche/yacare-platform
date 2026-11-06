import { getActiveCompany } from "@/modules/companies/get-active-company";
import { deleteGoodsReceipt } from "@/modules/purchasing/service";

type Context = { params: Promise<{ receiptId: string }> };
export async function DELETE(_request: Request, context: Context) {
  try {
    const { receiptId } = await context.params;
    const { company } = await getActiveCompany("purchasing.update");
    await deleteGoodsReceipt(company.id, receiptId);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo eliminar la recepción." }, { status: (error as { status?: number } | null | undefined)?.status ?? 400 });
  }
}
