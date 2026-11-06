import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  calculateOperationRequirements,
} from "@/modules/operations/calculations";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company } =
      await getActiveCompany("operations.read");

    const requirements =
      await calculateOperationRequirements(
        company.id,
        id
      );

    return NextResponse.json(
      requirements
    );
  } catch (error) {
    console.error(
      "GET /api/operations/[id]/requirements",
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