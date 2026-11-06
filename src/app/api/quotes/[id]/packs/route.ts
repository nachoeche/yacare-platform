import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  addPackToQuote,
} from "@/modules/quotes/actions";

import {
  calculateQuoteTotals,
} from "@/modules/quotes/calculations";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type AddPackBody = {
  packId?: string;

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

    const body: AddPackBody =
      await request.json();

    const packId =
      typeof body.packId ===
      "string"
        ? body.packId.trim()
        : "";

    if (!packId) {
      return Response.json(
        {
          error:
            "El pack es obligatorio.",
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

    const group =
      await addPackToQuote({
        companyId:
          company.id,

        quoteId: id,

        packId,

        quantity,

        position,
      });

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json(
      {
        group,
        totals,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error adding pack to quote:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo agregar el pack al presupuesto.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}