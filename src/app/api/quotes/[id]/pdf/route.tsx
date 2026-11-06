import { resolveDocumentBranding } from "@/modules/company-settings/branding";
import { renderToBuffer } from "@react-pdf/renderer";

import { QuotePdfDocument } from "@/components/quotes/quote-pdf-document";

import { getActiveCompany } from "@/modules/companies/get-active-company";
import { calculateQuoteTotals } from "@/modules/quotes/calculations";
import { getQuoteById } from "@/modules/quotes/queries";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.read");

    const quote =
      await getQuoteById(
        company.id,
        id
      );

    if (!quote) {
      return Response.json(
        {
          error:
            "Presupuesto no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    const totals =
      await calculateQuoteTotals(
        company.id,
        quote.id
      );

    const serializedQuote = {
      id: quote.id,

      title: quote.title,
      description: quote.description,

      status: quote.status,

      currency: quote.currency,

      finalPrice:
        quote.finalPrice === null
          ? null
          : Number(
              quote.finalPrice
            ),

      validUntil:
        quote.validUntil?.toISOString() ??
        null,

      internalNotes:
        quote.internalNotes,

      commercialNotes:
        quote.commercialNotes,

      createdAt:
        quote.createdAt.toISOString(),

      updatedAt:
        quote.updatedAt.toISOString(),

      client: quote.client,

      groups: quote.groups.map(
        (group) => ({
          id: group.id,

          sourcePackId:
            group.sourcePackId,

          parentGroupId:
            group.parentGroupId,

          name:
            group.name,

          description:
            group.description,

          quantity:
            Number(
              group.quantity
            ),

          position:
            group.position,
        })
      ),

      items: quote.items.map(
        (item) => ({
          id: item.id,

          groupId:
            item.groupId,

          sourceCatalogItemId:
            item.sourceCatalogItemId,

          sourceResourceId:
            item.sourceResourceId,

          type:
            item.type,

          name:
            item.name,

          description:
            item.description,

          unit:
            item.unit,

          quantity:
            Number(
              item.quantity
            ),

          unitCost:
            Number(
              item.unitCost
            ),

          unitPrice:
            Number(
              item.unitPrice
            ),

          position:
            item.position,
        })
      ),

      totals,
    };

    const branding = await resolveDocumentBranding(company.id, "QUOTE", quote.id);

    const pdfBuffer =
      await renderToBuffer(
        <QuotePdfDocument
          companyName={branding.name}
          companyLogo={branding.logoDataUri}
          quote={
            serializedQuote
          }
        />
      );

    const safeTitle =
      sanitizeFileName(
        quote.title
      );

    return new Response(
      new Uint8Array(
        pdfBuffer
      ),
      {
        status: 200,

        headers: {
          "Content-Type":
            "application/pdf",

          "Content-Disposition":
            `attachment; filename="${safeTitle}.pdf"`,

          "Cache-Control":
            "private, no-store",
        },
      }
    );
  } catch (error) {
    console.error(
      "Error generating quote PDF:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo generar el PDF del presupuesto.",
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 500,
      }
    );
  }
}

function sanitizeFileName(
  value: string
) {
  const cleaned =
    value
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        ""
      )
      .replace(
        /[^a-zA-Z0-9-_ ]/g,
        ""
      )
      .trim()
      .replace(/\s+/g, "-");

  return (
    cleaned ||
    "presupuesto"
  );
}