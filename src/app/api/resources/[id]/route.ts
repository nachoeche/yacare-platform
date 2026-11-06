import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

import {
  deleteResource,
  toggleResourceStatus,
  updateResource,
} from "@/modules/resources/actions";

import {
  getResourceById,
} from "@/modules/resources/queries";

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
      await getActiveCompany("resources.read");

    const resource =
      await getResourceById(
        company.id,
        id
      );

    if (!resource) {
      return Response.json(
        {
          error:
            "Recurso no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    return Response.json(
      resource
    );
  } catch (error) {
    console.error(
      "Error getting resource:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo obtener el recurso.",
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
      await getActiveCompany("resources.update");

    const body =
      await request.json();

    const existingResource =
      await getResourceById(
        company.id,
        id
      );

    if (!existingResource) {
      return Response.json(
        {
          error:
            "Recurso no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    const name =
      typeof body.name ===
      "string"
        ? body.name.trim()
        : "";

    if (!name) {
      return Response.json(
        {
          error:
            "El nombre del recurso es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    const cost =
      body.cost === null ||
      body.cost === undefined ||
      body.cost === ""
        ? undefined
        : Number(body.cost);

    const price =
      body.price === null ||
      body.price === undefined ||
      body.price === ""
        ? undefined
        : Number(body.price);

    const capacity =
      body.capacity === null ||
      body.capacity === undefined ||
      body.capacity === ""
        ? undefined
        : Number(
            body.capacity
          );

    const totalQuantity =
      body.totalQuantity ===
        null ||
      body.totalQuantity ===
        undefined ||
      body.totalQuantity ===
        ""
        ? undefined
        : Number(
            body.totalQuantity
          );

    const releasePolicy =
      body.releasePolicy ===
        undefined ||
      body.releasePolicy ===
        null ||
      body.releasePolicy ===
        ""
        ? existingResource.releasePolicy
        : body.releasePolicy;

    if (
      cost !== undefined &&
      (
        Number.isNaN(cost) ||
        cost < 0
      )
    ) {
      return Response.json(
        {
          error:
            "El costo debe ser un número mayor o igual a 0.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      price !== undefined &&
      (
        Number.isNaN(price) ||
        price < 0
      )
    ) {
      return Response.json(
        {
          error:
            "El precio debe ser un número mayor o igual a 0.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      capacity !== undefined &&
      (
        Number.isNaN(
          capacity
        ) ||
        capacity < 0
      )
    ) {
      return Response.json(
        {
          error:
            "La capacidad debe ser un número mayor o igual a 0.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      totalQuantity !==
        undefined &&
      (
        Number.isNaN(
          totalQuantity
        ) ||
        totalQuantity < 0
      )
    ) {
      return Response.json(
        {
          error:
            "La cantidad total debe ser un número mayor o igual a 0.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      releasePolicy !==
        "AUTO" &&
      releasePolicy !==
        "MANUAL"
    ) {
      return Response.json(
        {
          error:
            "La política de liberación no es válida.",
        },
        {
          status: 400,
        }
      );
    }

    const resource =
      await updateResource({
        companyId:
          company.id,

        resourceId:
          id,

        name,

        description:
          typeof body.description ===
          "string"
            ? body.description
            : undefined,

        type:
          typeof body.type ===
          "string"
            ? body.type
            : undefined,

        unit:
          typeof body.unit ===
          "string"
            ? body.unit
            : undefined,

        cost,

        price,

        capacity,

        capacityUnit:
          typeof body.capacityUnit ===
          "string"
            ? body.capacityUnit
            : undefined,

        totalQuantity,

        releasePolicy,

        isActive:
          typeof body.isActive ===
          "boolean"
            ? body.isActive
            : existingResource.isActive,
      });

    return Response.json(
      resource
    );
  } catch (error) {
    console.error(
      "Error updating resource:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo actualizar el recurso.",
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 500,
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

    const { company } =
      await getActiveCompany("resources.update");

    const body =
      await request.json();

    if (
      typeof body.isActive !==
      "boolean"
    ) {
      return Response.json(
        {
          error:
            "El estado es inválido.",
        },
        {
          status: 400,
        }
      );
    }

    const existingResource =
      await getResourceById(
        company.id,
        id
      );

    if (!existingResource) {
      return Response.json(
        {
          error:
            "Recurso no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    const resource =
      await toggleResourceStatus(
        company.id,
        id,
        body.isActive
      );

    return Response.json(
      resource
    );
  } catch (error) {
    console.error(
      "Error changing resource status:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo cambiar el estado del recurso.",
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 500,
      }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("resources.delete");

    const before = await getResourceById(company.id, id);

    await deleteResource(company.id, id);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "Resource",
      entityId: id,
      before: before ? { id: before.id, name: before.name } : undefined,
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting resource:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo eliminar el recurso." },
      { status: 409 }
    );
  }
}
