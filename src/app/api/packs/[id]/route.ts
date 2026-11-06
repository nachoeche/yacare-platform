import { NextResponse } from "next/server";

import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

import {
  getPackById,
} from "@/modules/packs/queries";

import {
  deletePack,
  togglePackStatus,
  updatePack,
} from "@/modules/packs/actions";

import {
  calculatePackCost,
} from "@/modules/packs/cost";

import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type PackCatalogItemBody = {
  catalogItemId: string;
  quantity: number;
};

type PackResourceBody = {
  resourceId: string;
  quantity: number;
};

type PackChildBody = {
  childPackId: string;
  quantity: number;
};

type PackRequestBody = {
  name?: string;
  description?: string;
  catalogItems?: PackCatalogItemBody[];
  resources?: PackResourceBody[];
  childPacks?: PackChildBody[];
  isActive?: boolean;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } =
      await context.params;

    const { company } =
      await getActiveCompany("packs.read");

    const pack =
      await getPackById(
        company.id,
        id
      );

    if (!pack) {
      return NextResponse.json(
        {
          error:
            "Pack no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    const calculatedCost =
      await calculatePackCost(
        company.id,
        id
      );

    return NextResponse.json({
      ...pack,
      calculatedCost,
    });
  } catch (error) {
    console.error(
      "GET /api/packs/[id] error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudo obtener el pack.",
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
      await getActiveCompany("packs.update");

    const currentPack =
      await getPackById(
        company.id,
        id
      );

    if (!currentPack) {
      return NextResponse.json(
        {
          error:
            "Pack no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    const body: PackRequestBody =
      await request.json();

    const name =
      typeof body.name ===
      "string"
        ? body.name.trim()
        : "";

    if (!name) {
      return NextResponse.json(
        {
          error:
            "El nombre del pack es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    const catalogItems =
      Array.isArray(
        body.catalogItems
      )
        ? body.catalogItems
        : [];

    const resources =
      Array.isArray(
        body.resources
      )
        ? body.resources
        : [];

    const childPacks =
      Array.isArray(
        body.childPacks
      )
        ? body.childPacks
        : [];

    const pack =
      await updatePack({
        companyId:
          company.id,

        packId:
          id,

        name,

        description:
          typeof body.description ===
          "string"
            ? body.description
            : undefined,

        catalogItems:
          catalogItems.map(
            (item) => ({
              catalogItemId:
                String(
                  item.catalogItemId
                ),

              quantity:
                Number(
                  item.quantity
                ),
            })
          ),

        resources:
          resources.map(
            (item) => ({
              resourceId:
                String(
                  item.resourceId
                ),

              quantity:
                Number(
                  item.quantity
                ),
            })
          ),

        childPacks:
          childPacks.map(
            (item) => ({
              childPackId:
                String(
                  item.childPackId
                ),

              quantity:
                Number(
                  item.quantity
                ),
            })
          ),

        isActive:
          typeof body.isActive ===
          "boolean"
            ? body.isActive
            : currentPack.isActive,
      });

    if (!pack) {
      return NextResponse.json(
        {
          error:
            "No se pudo actualizar el pack.",
        },
        {
          status: 500,
        }
      );
    }

    const calculatedCost =
      await calculatePackCost(
        company.id,
        id
      );

    return NextResponse.json({
      ...pack,
      calculatedCost,
    });
  } catch (error) {
    console.error(
      "PUT /api/packs/[id] error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo actualizar el pack.",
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

    const { company } =
      await getActiveCompany("packs.update");

    const pack =
      await getPackById(
        company.id,
        id
      );

    if (!pack) {
      return NextResponse.json(
        {
          error:
            "Pack no encontrado.",
        },
        {
          status: 404,
        }
      );
    }

    const body =
      await request.json();

    if (
      typeof body.isActive !==
      "boolean"
    ) {
      return NextResponse.json(
        {
          error:
            "El campo isActive debe ser booleano.",
        },
        {
          status: 400,
        }
      );
    }

    const updatedPack =
      await togglePackStatus(
        company.id,
        id,
        body.isActive
      );

    return NextResponse.json(
      updatedPack
    );
  } catch (error) {
    console.error(
      "PATCH /api/packs/[id] error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo cambiar el estado del pack.",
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
    const { id } = await context.params;
    const { company, session } = await getActiveCompany("packs.delete");

    const before = await getPackById(company.id, id);

    await deletePack(company.id, id);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "Pack",
      entityId: id,
      before: before ? { id: before.id, name: before.name } : undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/packs/[id] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo eliminar el pack." },
      { status: 409 }
    );
  }
}
