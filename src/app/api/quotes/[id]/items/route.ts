import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  addCatalogItemToQuote,
  addResourceToQuote,
} from "@/modules/quotes/actions";

import {
  calculateQuoteTotals,
} from "@/modules/quotes/calculations";

import {
  getQuoteById,
} from "@/modules/quotes/queries";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type AddQuoteItemBody = {
  catalogItemId?: string;
  resourceId?: string;

  groupId?: string | null;

  quantity?:
    | number
    | string;

  position?:
    | number
    | string;
};

export async function POST(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.update");

    const body: AddQuoteItemBody =
      await request.json();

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

    const catalogItemId =
      typeof body.catalogItemId ===
      "string"
        ? body.catalogItemId.trim()
        : "";

    const resourceId =
      typeof body.resourceId ===
      "string"
        ? body.resourceId.trim()
        : "";

    if (
      (!catalogItemId &&
        !resourceId) ||
      (catalogItemId &&
        resourceId)
    ) {
      return Response.json(
        {
          error:
            "Debe indicarse un producto/servicio o un recurso.",
        },
        { status: 400 }
      );
    }

    const quantity =
      body.quantity ===
        undefined ||
      body.quantity === ""
        ? 1
        : Number(
            body.quantity
          );

    if (
      Number.isNaN(
        quantity
      ) ||
      quantity <= 0
    ) {
      return Response.json(
        {
          error:
            "La cantidad debe ser mayor a cero.",
        },
        { status: 400 }
      );
    }

    const position =
      body.position ===
        undefined ||
      body.position === ""
        ? undefined
        : Number(
            body.position
          );

    if (
      position !== undefined &&
      (
        !Number.isInteger(
          position
        ) ||
        position < 0
      )
    ) {
      return Response.json(
        {
          error:
            "La posición es inválida.",
        },
        { status: 400 }
      );
    }

    const groupId =
      typeof body.groupId ===
      "string" &&
      body.groupId.trim()
        ? body.groupId.trim()
        : null;

    /*
     * Importante:
     * si enviamos un groupId,
     * verificamos que realmente
     * pertenezca a este presupuesto.
     */
    if (groupId) {
      const groupExists =
        quote.groups.some(
          (group) =>
            group.id ===
            groupId
        );

      if (!groupExists) {
        return Response.json(
          {
            error:
              "El grupo indicado no pertenece al presupuesto.",
          },
          { status: 400 }
        );
      }
    }

    const item =
      catalogItemId
        ? await addCatalogItemToQuote(
            {
              companyId:
                company.id,

              quoteId: id,

              catalogItemId,

              groupId,

              quantity,

              position,
            }
          )
        : await addResourceToQuote(
            {
              companyId:
                company.id,

              quoteId: id,

              resourceId,

              groupId,

              quantity,

              position,
            }
          );

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json(
      {
        item,
        totals,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error adding quote item:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo agregar el ítem al presupuesto.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}