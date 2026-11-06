import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  deleteQuoteGroup,
  updateQuoteGroup,
} from "@/modules/quotes/actions";

import {
  calculateQuoteTotals,
} from "@/modules/quotes/calculations";

type RouteContext = {
  params: Promise<{
    id: string;
    groupId: string;
  }>;
};

type UpdateQuoteGroupBody = {
  name?: string;

  description?:
    | string
    | null;

  quantity?:
    | number
    | string;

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
      groupId,
    } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.update");

    const body: UpdateQuoteGroupBody =
      await request.json();

    if (
      body.name !==
        undefined &&
      (
        typeof body.name !==
          "string" ||
        !body.name.trim()
      )
    ) {
      return Response.json(
        {
          error:
            "El nombre del grupo no puede estar vacío.",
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

    const group =
      await updateQuoteGroup({
        companyId:
          company.id,

        quoteId: id,

        quoteGroupId:
          groupId,

        name:
          typeof body.name ===
          "string"
            ? body.name
            : undefined,

        description:
          body.description,

        quantity,

        position,
      });

    const totals =
      await calculateQuoteTotals(
        company.id,
        id
      );

    return Response.json({
      group,
      totals,
    });
  } catch (error) {
    console.error(
      "Error updating quote group:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo actualizar el grupo.";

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
      groupId,
    } =
      await context.params;

    const { company } =
      await getActiveCompany("quotes.update");

    await deleteQuoteGroup(
      company.id,
      id,
      groupId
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
      "Error deleting quote group:",
      error
    );

    const message =
      error instanceof Error
        ? error.message
        : "No se pudo eliminar el grupo.";

    return Response.json(
      {
        error: message,
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 400 }
    );
  }
}