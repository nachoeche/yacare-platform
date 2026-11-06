import { NextResponse } from "next/server";

import {
  createPack,
} from "@/modules/packs/actions";

import {
  getPacks,
} from "@/modules/packs/queries";

import {
  calculatePackCost,
} from "@/modules/packs/cost";

import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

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

export async function GET() {
  try {
    const { company } =
      await getActiveCompany("packs.read");

    const packs =
      await getPacks(
        company.id
      );

    const packsWithCost =
      await Promise.all(
        packs.map(
          async (pack) => {
            const cost =
              await calculatePackCost(
                company.id,
                pack.id
              );

            return {
              ...pack,
              calculatedCost:
                cost,
            };
          }
        )
      );

    return NextResponse.json(
      packsWithCost
    );
  } catch (error) {
    console.error(
      "GET /api/packs error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "No se pudieron obtener los packs.",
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
      await getActiveCompany("packs.create");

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
      await createPack({
        companyId:
          company.id,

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
      });

    if (!pack) {
      return NextResponse.json(
        {
          error:
            "No se pudo crear el pack.",
        },
        {
          status: 500,
        }
      );
    }

    const calculatedCost =
      await calculatePackCost(
        company.id,
        pack.id
      );

    return NextResponse.json(
      {
        ...pack,
        calculatedCost,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "POST /api/packs error:",
      error
    );

    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "No se pudo crear el pack.",
      },
      {
        status: (error as { status?: number } | null | undefined)?.status ?? 400,
      }
    );
  }
}