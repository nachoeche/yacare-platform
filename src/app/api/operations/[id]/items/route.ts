import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  addCatalogItemToOperation,
  addResourceToOperation,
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

    const groupId =
      normalizeOptionalString(
        body.groupId
      );

    const catalogItemId =
      normalizeOptionalString(
        body.catalogItemId
      );

    const resourceId =
      normalizeOptionalString(
        body.resourceId
      );

    if (
      catalogItemId &&
      resourceId
    ) {
      return NextResponse.json(
        {
          error:
            "Debe indicar un producto/servicio o un recurso, no ambos.",
        },
        {
          status: 400,
        }
      );
    }

    if (catalogItemId) {
      const item =
        await addCatalogItemToOperation(
          company.id,
          id,
          {
            catalogItemId,
            quantity,
            groupId,
          }
        );

      return NextResponse.json(
        item,
        {
          status: 201,
        }
      );
    }

    if (resourceId) {
      const item =
        await addResourceToOperation(
          company.id,
          id,
          {
            resourceId,
            quantity,
            groupId,
          }
        );

      return NextResponse.json(
        item,
        {
          status: 201,
        }
      );
    }

    return NextResponse.json(
      {
        error:
          "Debe indicar catalogItemId o resourceId.",
      },
      {
        status: 400,
      }
    );
  } catch (error) {
    console.error(
      "POST /api/operations/[id]/items",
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