import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  deleteOperationGroup,
  updateOperationGroup,
} from "@/modules/operations/actions";

type RouteContext = {
  params: Promise<{
    id: string;
    groupId: string;
  }>;
};

export async function PUT(
  request: Request,
  context: RouteContext
) {
  try {
    const {
      id,
      groupId,
    } =
      await context.params;

    const { company } =
      await getActiveCompany("operations.update");

    const body =
      await request.json();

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

    const group =
      await updateOperationGroup(
        company.id,
        id,
        groupId,
        {
          quantity,
          position,
        }
      );

    return NextResponse.json(
      group
    );
  } catch (error) {
    console.error(
      "PUT /api/operations/[id]/groups/[groupId]",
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
      groupId,
    } =
      await context.params;

    const { company } =
      await getActiveCompany("operations.update");

    await deleteOperationGroup(
      company.id,
      id,
      groupId
    );

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    console.error(
      "DELETE /api/operations/[id]/groups/[groupId]",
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

function getErrorMessage(
  error: unknown
) {
  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado.";
}