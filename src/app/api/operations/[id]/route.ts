import {
  NextResponse,
} from "next/server";

import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

import {
  deleteDraftOperation,
  confirmOperation,
  releaseOperationResource,
  updateOperation,
  updateOperationStatus,
} from "@/modules/operations/actions";

import {
  calculateOperationAvailability,
} from "@/modules/operations/availability";

import {
  calculateOperationRequirements,
} from "@/modules/operations/calculations";

import {
  getPendingManualResourceReservations,
} from "@/modules/operations/reservations";

import {
  getOperationById,
} from "@/modules/operations/queries";

import type {
  OperationStatusValue,
  OperationTypeValue,
  UpdateOperationInput,
} from "@/modules/operations/types";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

const OPERATION_TYPES:
  OperationTypeValue[] = [
    "EVENT",
    "SALE",
    "ORDER",
    "RENTAL",
    "SERVICE",
    "INTERNAL",
    "OTHER",
  ];

const OPERATION_STATUSES:
  OperationStatusValue[] = [
    "DRAFT",
    "PLANNED",
    "IN_PREPARATION",
    "IN_PROGRESS",
    "COMPLETED",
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
      await getActiveCompany("operations.read");

    const operation =
      await getOperationById(
        company.id,
        id
      );

    if (!operation) {
      return NextResponse.json(
        {
          error:
            "La operación no existe.",
        },
        {
          status: 404,
        }
      );
    }

    const [
      requirements,
      availability,
      pendingResourceReleases,
    ] =
      await Promise.all([
        calculateOperationRequirements(
          company.id,
          id
        ),

        calculateOperationAvailability(
          company.id,
          id
        ),

        getPendingManualResourceReservations(
          company.id,
          id
        ),
      ]);

    return NextResponse.json({
      operation,
      requirements,
      availability,
      pendingResourceReleases,
    });
  } catch (error) {
    console.error(
      "GET /api/operations/[id]",
      error
    );

    return NextResponse.json(
      {
        error:
          getErrorMessage(
            error
          ),
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 500,
      }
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
            "El nombre de la operación es obligatorio.",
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

    const input:
      UpdateOperationInput =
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
      await updateOperation(
        company.id,
        id,
        input
      );

    return NextResponse.json(
      operation
    );
  } catch (error) {
    console.error(
      "PUT /api/operations/[id]",
      error
    );

    return NextResponse.json(
      {
        error:
          getErrorMessage(
            error
          ),
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 400,
      }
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

    const body =
      await request.json();

    const permission = body.action === "CONFIRM" ? "operations.confirm" : "operations.update";
    const { company, session } =
      await getActiveCompany(permission);

    if (
      body.action ===
      "CONFIRM"
    ) {
      const result =
        await confirmOperation(
          company.id,
          id
        );

      await recordAuditLogSafe({
        companyId: company.id,
        userId: session.user.id,
        action: AUDIT_ACTIONS.OPERATION_CONFIRM,
        entityType: "Operation",
        entityId: id,
        before: { status: "DRAFT", confirmedAt: null },
        after: {
          status: result.operation.status,
          confirmedAt: result.operation.confirmedAt,
        },
      });

      return NextResponse.json(
        result
      );
    }

    if (
      body.action ===
      "RELEASE_RESOURCE"
    ) {
      if (
        typeof body.reservationId !==
          "string" ||
        !body.reservationId.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "La reserva del recurso es obligatoria.",
          },
          {
            status: 400,
          }
        );
      }

      const result =
        await releaseOperationResource(
          company.id,
          id,
          body.reservationId
        );

      return NextResponse.json(
        result
      );
    }

    if (
      !isOperationStatus(
        body.status
      )
    ) {
      return NextResponse.json(
        {
          error:
            "El estado de la operación no es válido.",
        },
        {
          status: 400,
        }
      );
    }

    const beforeOperation = await getOperationById(company.id, id);

    const operation =
      await updateOperationStatus(
        company.id,
        id,
        body.status
      );

    if (
      body.status === "COMPLETED" &&
      beforeOperation?.status !== "COMPLETED"
    ) {
      await recordAuditLogSafe({
        companyId: company.id,
        userId: session.user.id,
        action: AUDIT_ACTIONS.OPERATION_COMPLETE,
        entityType: "Operation",
        entityId: id,
        before: { status: beforeOperation?.status ?? null },
        after: { status: operation.status },
      });
    }

    return NextResponse.json(
      operation
    );
  } catch (error) {
    console.error(
      "PATCH /api/operations/[id]",
      error
    );

    return NextResponse.json(
      {
        error:
          getErrorMessage(
            error
          ),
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
    typeof value ===
      "string" &&
    OPERATION_TYPES.includes(
      value as OperationTypeValue
    )
  );
}

function isOperationStatus(
  value: unknown
): value is OperationStatusValue {
  return (
    typeof value ===
      "string" &&
    OPERATION_STATUSES.includes(
      value as OperationStatusValue
    )
  );
}

function normalizeOptionalString(
  value: unknown
): string | null {
  if (
    typeof value !==
    "string"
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


export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("operations.delete");

    const before = await getOperationById(company.id, id);

    await deleteDraftOperation(company.id, id);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "Operation",
      entityId: id,
      before: before
        ? { id: before.id, name: before.name, status: before.status }
        : undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/operations/[id]", error);
    return NextResponse.json(
      { error: getErrorMessage(error) },
      { status: 409 }
    );
  }
}
