import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  deleteQuoteItem,
  updateQuoteItem,
} from "@/modules/quotes/actions";

import {
  calculateQuoteTotals,
} from "@/modules/quotes/calculations";

type RouteContext = {
  params: Promise<{
    id: string;
    itemId: string;
  }>;
};

type UpdateQuoteItemBody = {
  name?: string;

  description?:
    | string
    | null;

  unit?:
    | string
    | null;

  quantity?:
    | number
    | string;

  unitCost?:
    | number
    | string;

  unitPrice?:
    | number
    | string;
  pricingModeSnapshot?: "PER_UNIT" | "PER_DAY" | "PER_PERSON" | "PER_SERVICE" | "FIXED" | null;
  pricingMultiplierSnapshot?: number | string;

  position?:
    | number
    | string;
};

export async function PUT(
  request: Request,
  context: RouteContext
) {
  try {
    const {
      id,
      itemId,
    } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.update");

    const body: UpdateQuoteItemBody =
      await request.json();

    const name =
      typeof body.name ===
      "string"
        ? body.name.trim()
        : "";

    if (!name) {
      return Response.json(
        {
          error:
            "El nombre del ítem es obligatorio.",
        },
        { status: 400 }
      );
    }

    const quantity =
      Number(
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

    const unitCost =
      Number(
        body.unitCost
      );

    if (
      Number.isNaN(
        unitCost
      ) ||
      unitCost < 0
    ) {
      return Response.json(
        {
          error:
            "El costo debe ser mayor o igual a cero.",
        },
        { status: 400 }
      );
    }

    const unitPrice =
      Number(
        body.unitPrice
      );

    if (
      Number.isNaN(
        unitPrice
      ) ||
      unitPrice < 0
    ) {
      return Response.json(
        {
          error:
            "El precio debe ser mayor o igual a cero.",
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

    const allowedPricingModes = new Set(["PER_UNIT", "PER_DAY", "PER_PERSON", "PER_SERVICE", "FIXED"]);
    const pricingModeSnapshot = body.pricingModeSnapshot == null ? null : String(body.pricingModeSnapshot);
    if (pricingModeSnapshot && !allowedPricingModes.has(pricingModeSnapshot)) {
      return Response.json({ error: "Modalidad de precio inválida." }, { status: 400 });
    }
    const pricingMultiplierSnapshot = body.pricingMultiplierSnapshot === undefined ? 1 : Number(body.pricingMultiplierSnapshot);
    if (!Number.isFinite(pricingMultiplierSnapshot) || pricingMultiplierSnapshot <= 0) {
      return Response.json({ error: "El multiplicador de tarifa debe ser mayor a cero." }, { status: 400 });
    }

    const item =
      await updateQuoteItem({
        companyId:
          company.id,

        quoteId: id,

        quoteItemId:
          itemId,

        name,

        description:
          body.description,

        unit:
          body.unit,

        quantity,

        unitCost,

        unitPrice,
        pricingModeSnapshot: pricingModeSnapshot as any,
        pricingMultiplierSnapshot,

        position,
      });

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json({
      item,
      totals,
    });
  } catch (error) {
    console.error(
      "Error updating quote item:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el ítem.";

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
    const {
      id,
      itemId,
    } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.update");

    await deleteQuoteItem(
      company.id,
      id,
      itemId
    );

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json({
      success: true,
      totals,
    });
  } catch (error) {
    console.error(
      "Error deleting quote item:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo eliminar el ítem.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}