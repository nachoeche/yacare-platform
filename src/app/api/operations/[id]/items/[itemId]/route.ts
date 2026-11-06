import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  deleteOperationItem,
  updateOperationItem,
} from "@/modules/operations/actions";

type RouteContext = {
  params: Promise<{
    id: string;
    itemId: string;
  }>;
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
      await getActiveCompany("operations.update");

    const body =
      await request.json();

    if (
      typeof body.name !==
        "string" ||
      !body.name.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "El nombre es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    const quantity =
      Number(body.quantity);

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      return NextResponse.json(
        {
          error:
            "La cantidad debe ser mayor a cero.",
        },
        {
          status: 400,
        }
      );
    }

    const unitCost =
      Number(body.unitCost);

    if (
      !Number.isFinite(unitCost) ||
      unitCost < 0
    ) {
      return NextResponse.json(
        {
          error:
            "El costo unitario debe ser mayor o igual a cero.",
        },
        {
          status: 400,
        }
      );
    }

    const position =
      Number(body.position ?? 0);

    if (
      !Number.isInteger(
        position
      ) ||
      position < 0
    ) {
      return NextResponse.json(
        {
          error:
            "La posición no es válida.",
        },
        {
          status: 400,
        }
      );
    }

    const item =
      await updateOperationItem(
        company.id,
        id,
        itemId,
        {
          name:
            body.name,

          description:
            normalizeOptionalString(
              body.description
            ),

          unit:
            normalizeOptionalString(
              body.unit
            ),

          quantity,

          unitCost,

          position,
        }
      );

    return NextResponse.json(
      item
    );
  } catch (error) {
    console.error(
      "PUT /api/operations/[id]/items/[itemId]",
      error
    );

    return NextResponse.json(
      {
        error:
          getErrorMessage(error),
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 400,
      }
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
      await getActiveCompany("operations.update");

    await deleteOperationItem(
      company.id,
      id,
      itemId
    );

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error(
      "DELETE /api/operations/[id]/items/[itemId]",
      error
    );

    return NextResponse.json(
      {
        error:
          getErrorMessage(error),
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 400,
      }
    );
  }
}

function normalizeOptionalString(
  value: unknown
): string | null {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  const normalized =
    value.trim();

  return normalized
    ? normalized
    : null;
}

function getErrorMessage(
  error: unknown
) {
  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado.";
}