import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

import {
  deleteDraftQuote,
  updateQuote,
  updateQuoteStatus,
} from "@/modules/quotes/actions";

import {
  calculateQuoteTotals,
} from "@/modules/quotes/calculations";

import {
  getQuoteById,
} from "@/modules/quotes/queries";

import type {
  QuoteStatusValue,
} from "@/modules/quotes/types";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type UpdateQuoteBody = {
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

type UpdateStatusBody = {
  status?: string;
};

const VALID_STATUSES:
  QuoteStatusValue[] = [
    "DRAFT",
    "SENT",
    "ACCEPTED",
    "REJECTED",
    "CANCELLED",
  ];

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
        { status: 404 }
      );
    }

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json({
      ...quote,
      totals,
    });
  } catch (error) {
    console.error(
      "Error getting quote:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo obtener el presupuesto.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function PUT(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.update");

    const body: UpdateQuoteBody =
      await request.json();

    const existingQuote =
      await getQuoteById(
        company.id,
        id
      );

    if (!existingQuote) {
      return Response.json(
        {
          error:
            "Presupuesto no encontrado.",
        },
        { status: 404 }
      );
    }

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
      await updateQuote({
        companyId:
          company.id,

        quoteId: id,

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
        id
      );

    return Response.json({
      ...quote,
      totals,
    });
  } catch (error) {
    console.error(
      "Error updating quote:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el presupuesto.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company, session } =
      await getActiveCompany("quotes.approve");

    const body: UpdateStatusBody =
      await request.json();

    if (
      typeof body.status !==
      "string" ||
      !VALID_STATUSES.includes(
        body.status as QuoteStatusValue
      )
    ) {
      return Response.json(
        {
          error:
            "El estado del presupuesto es inválido.",
        },
        { status: 400 }
      );
    }

    const existingQuote =
      await getQuoteById(
        company.id,
        id
      );

    if (!existingQuote) {
      return Response.json(
        {
          error:
            "Presupuesto no encontrado.",
        },
        { status: 404 }
      );
    }

    const quote =
      await updateQuoteStatus(
        company.id,
        id,
        body.status as QuoteStatusValue
      );

    if (
      body.status === "ACCEPTED" &&
      existingQuote.status !== "ACCEPTED"
    ) {
      await recordAuditLogSafe({
        companyId: company.id,
        userId: session.user.id,
        action: AUDIT_ACTIONS.QUOTE_ACCEPT,
        entityType: "Quote",
        entityId: id,
        before: { status: existingQuote.status },
        after: { status: quote.status },
      });
    }

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json({
      ...quote,
      totals,
    });
  } catch (error) {
    console.error(
      "Error changing quote status:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo cambiar el estado del presupuesto.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company, session } =
      await getActiveCompany("quotes.delete");

    const before = await getQuoteById(company.id, id);

    await deleteDraftQuote(
      company.id,
      id
    );

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "Quote",
      entityId: id,
      before: before
        ? { id: before.id, title: before.title, status: before.status }
        : undefined,
    });

    return Response.json({
      success: true,
    });
  } catch (error) {
    console.error(
      "Error deleting quote:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo eliminar el presupuesto.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}
