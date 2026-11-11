import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  createQuote,
} from "@/modules/quotes/actions";

import {
  calculateQuoteTotals,
  calculateQuoteTotalsBatch,
} from "@/modules/quotes/calculations";

import {
  getQuotes,
} from "@/modules/quotes/queries";

type CreateQuoteBody = {
  clientId?: string;

  title?: string;
  description?: string;

  validUntil?: string | null;

  currency?: string;
  priceListId?: string | null;
  pricingDate?: string | null;

  finalPrice?:
    | number
    | string
    | null;

  internalNotes?: string;
  commercialNotes?: string;
};

export async function GET() {
  try {
    const { company } =
      await getActiveCompany("quotes.read");

    const quotes =
      await getQuotes(
        company.id
      );

    const totalsByQuote = await calculateQuoteTotalsBatch(company.id, quotes.map((quote) => quote.id));
    const quotesWithTotals = quotes.map((quote) => {
      const totals = totalsByQuote.get(quote.id);
      if (!totals) throw new Error("No se pudieron calcular los totales del presupuesto.");
      return { ...quote, totals };
    });

    return Response.json(
      quotesWithTotals
    );
  } catch (error) {
    console.error(
      "Error getting quotes:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudieron obtener los presupuestos.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function POST(
  request: Request
) {
  try {
    const { company } =
      await getActiveCompany("quotes.create");

    const body: CreateQuoteBody =
      await request.json();

    const clientId =
      typeof body.clientId ===
      "string"
        ? body.clientId.trim()
        : "";

    if (!clientId) {
      return Response.json(
        {
          error:
            "El cliente es obligatorio.",
        },
        { status: 400 }
      );
    }

    const title =
      typeof body.title ===
      "string"
        ? body.title.trim()
        : "";

    if (!title) {
      return Response.json(
        {
          error:
            "El título del presupuesto es obligatorio.",
        },
        { status: 400 }
      );
    }

    let validUntil:
      | Date
      | null
      | undefined;

    if (
      body.validUntil ===
        null ||
      body.validUntil === ""
    ) {
      validUntil = null;
    } else if (
      typeof body.validUntil ===
      "string"
    ) {
      const parsedDate =
        new Date(
          body.validUntil
        );

      if (
        Number.isNaN(
          parsedDate.getTime()
        )
      ) {
        return Response.json(
          {
            error:
              "La fecha de validez es inválida.",
          },
          { status: 400 }
        );
      }

      validUntil = parsedDate;
    }

    const finalPrice =
      body.finalPrice ===
        null ||
      body.finalPrice ===
        undefined ||
      body.finalPrice === ""
        ? null
        : Number(
            body.finalPrice
          );

    if (
      finalPrice !== null &&
      (
        Number.isNaN(
          finalPrice
        ) ||
        finalPrice < 0
      )
    ) {
      return Response.json(
        {
          error:
            "El precio final debe ser un número mayor o igual a 0.",
        },
        { status: 400 }
      );
    }

    const quote =
      await createQuote({
        companyId:
          company.id,

        clientId,

        title,

        description:
          typeof body.description ===
          "string"
            ? body.description
            : undefined,

        validUntil,

        currency:
          typeof body.currency ===
          "string"
            ? body.currency
            : undefined,

        priceListId:
          typeof body.priceListId === "string" && body.priceListId.trim()
            ? body.priceListId.trim()
            : null,

        pricingDate:
          typeof body.pricingDate === "string" && body.pricingDate
            ? new Date(body.pricingDate)
            : null,

        finalPrice,

        internalNotes:
          typeof body.internalNotes ===
          "string"
            ? body.internalNotes
            : undefined,

        commercialNotes:
          typeof body.commercialNotes ===
          "string"
            ? body.commercialNotes
            : undefined,
      });

    const totals =
      await calculateQuoteTotals(
        company.id,
        quote.id
      );

    return Response.json(
      {
        ...quote,
        totals,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error creating quote:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo crear el presupuesto.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}