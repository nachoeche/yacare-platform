import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  createManualOperation,
  createOperationFromQuote,
} from "@/modules/operations/actions";

import { getOperations } from "@/modules/operations/queries";

import type {
  CreateManualOperationInput,
  CreateOperationFromQuoteInput,
  OperationTypeValue,
} from "@/modules/operations/types";

const OPERATION_TYPES: OperationTypeValue[] = [
  "EVENT",
  "SALE",
  "ORDER",
  "RENTAL",
  "SERVICE",
  "INTERNAL",
  "OTHER",
];

export async function GET() {
  try {
    const { company } =
      await getActiveCompany("operations.read");

    const operations =
      await getOperations(company.id);

    return NextResponse.json(
      operations
    );
  } catch (error) {
    console.error(
      "GET /api/operations",
      error
    );

    return NextResponse.json(
      {
        error:
          getErrorMessage(error),
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 500,
      }
    );
  }
}

export async function POST(
  request: Request
) {
  try {
    const { company } =
      await getActiveCompany("operations.create");

    const body =
      await request.json();

    if (
      body.mode !== "MANUAL" &&
      body.mode !== "QUOTE"
    ) {
      return NextResponse.json(
        {
          error:
            "El modo de creación debe ser MANUAL o QUOTE.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !isOperationType(
        body.type
      )
    ) {
      return NextResponse.json(
        {
          error:
            "El tipo de operación no es válido.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      body.mode === "QUOTE"
    ) {
      if (
        typeof body.quoteId !==
          "string" ||
        !body.quoteId.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "El presupuesto es obligatorio.",
          },
          {
            status: 400,
          }
        );
      }

      const input: CreateOperationFromQuoteInput =
        {
          quoteId:
            body.quoteId,

          name:
            normalizeOptionalString(
              body.name
            ) ??
            undefined,

          type:
            body.type,

          startsAt:
            normalizeOptionalString(
              body.startsAt
            ),

          endsAt:
            normalizeOptionalString(
              body.endsAt
            ),

          deliveryAt:
            normalizeOptionalString(
              body.deliveryAt
            ),

          pickupAt:
            normalizeOptionalString(
              body.pickupAt
            ),

          responsibleName:
            normalizeOptionalString(
              body.responsibleName
            ),

          responsibleEmployeeId:
            normalizeOptionalString(
              body.responsibleEmployeeId
            ),

          carrierId: normalizeOptionalString(body.carrierId),
          vehicleId: normalizeOptionalString(body.vehicleId),
          pickupCarrierId: normalizeOptionalString(body.pickupCarrierId),
          pickupVehicleId: normalizeOptionalString(body.pickupVehicleId),

          location:
            normalizeOptionalString(
              body.location
            ),

          internalNotes:
            normalizeOptionalString(
              body.internalNotes
            ),
        };

      const operation =
        await createOperationFromQuote(
          company.id,
          input
        );

      return NextResponse.json(
        operation,
        {
          status: 201,
        }
      );
    }

    if (
      typeof body.name !==
        "string" ||
      !body.name.trim()
    ) {
      return NextResponse.json(
        {
          error:
            "El nombre de la operación es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    const input: CreateManualOperationInput =
      {
        clientId:
          normalizeOptionalString(
            body.clientId
          ),

        name:
          body.name,

        description:
          normalizeOptionalString(
            body.description
          ),

        type:
          body.type,

        startsAt:
          normalizeOptionalString(
            body.startsAt
          ),

        endsAt:
          normalizeOptionalString(
            body.endsAt
          ),

        deliveryAt: normalizeOptionalString(body.deliveryAt),
        pickupAt: normalizeOptionalString(body.pickupAt),
        responsibleName: normalizeOptionalString(body.responsibleName),
        responsibleEmployeeId: normalizeOptionalString(body.responsibleEmployeeId),
        carrierId: normalizeOptionalString(body.carrierId),
        vehicleId: normalizeOptionalString(body.vehicleId),
        pickupCarrierId: normalizeOptionalString(body.pickupCarrierId),
        pickupVehicleId: normalizeOptionalString(body.pickupVehicleId),

        location:
          normalizeOptionalString(
            body.location
          ),

        internalNotes:
          normalizeOptionalString(
            body.internalNotes
          ),
      };

    const operation =
      await createManualOperation(
        company.id,
        input
      );

    return NextResponse.json(
      operation,
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "POST /api/operations",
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

function isOperationType(
  value: unknown
): value is OperationTypeValue {
  return (
    typeof value === "string" &&
    OPERATION_TYPES.includes(
      value as OperationTypeValue
    )
  );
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