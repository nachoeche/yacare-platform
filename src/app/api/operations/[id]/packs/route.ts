import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  addPackToOperation,
} from "@/modules/operations/actions";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(
  request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company } =
      await getActiveCompany("operations.update");

    const body =
      await request.json();

    const packId =
      normalizeOptionalString(
        body.packId
      );

    if (!packId) {
      return NextResponse.json(
        {
          error:
            "El Pack es obligatorio.",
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

    const group =
      await addPackToOperation(
        company.id,
        id,
        {
          packId,
          quantity,

          parentGroupId:
            normalizeOptionalString(
              body.parentGroupId
            ),
        }
      );

    return NextResponse.json(
      group,
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "POST /api/operations/[id]/packs",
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