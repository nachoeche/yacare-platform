import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  createResource,
} from "@/modules/resources/actions";

import {
  getResources,
} from "@/modules/resources/queries";

export async function GET() {
  try {
    const { company } =
      await getActiveCompany("resources.read");

    const resources =
      await getResources(company.id);

    return Response.json(resources);
  } catch (error) {
    console.error(
      "Error getting resources:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudieron obtener los recursos.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function POST(
  request: Request
) {
  try {
    const { company } =
      await getActiveCompany("resources.create");

    const body =
      await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    if (!name) {
      return Response.json(
        {
          error:
            "El nombre del recurso es obligatorio.",
        },
        { status: 400 }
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
        : Number(body.capacity);

    const totalQuantity =
      body.totalQuantity === null ||
      body.totalQuantity === undefined ||
      body.totalQuantity === ""
        ? undefined
        : Number(body.totalQuantity);

    const releasePolicy =
      body.releasePolicy === undefined ||
      body.releasePolicy === null ||
      body.releasePolicy === ""
        ? "AUTO"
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
        { status: 400 }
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
        { status: 400 }
      );
    }

    if (
      capacity !== undefined &&
      (
        Number.isNaN(capacity) ||
        capacity < 0
      )
    ) {
      return Response.json(
        {
          error:
            "La capacidad debe ser un número mayor o igual a 0.",
        },
        { status: 400 }
      );
    }

    if (
      totalQuantity !== undefined &&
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
        { status: 400 }
      );
    }

    if (
      releasePolicy !== "AUTO" &&
      releasePolicy !== "MANUAL"
    ) {
      return Response.json(
        {
          error:
            "La política de liberación no es válida.",
        },
        { status: 400 }
      );
    }

    const resource =
      await createResource({
        companyId:
          company.id,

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
      });

    return Response.json(
      resource,
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error creating resource:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo crear el recurso.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}