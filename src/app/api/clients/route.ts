import { getActiveTenant } from "@/modules/companies/get-active-company";

import {
  createClient,
} from "@/modules/clients/actions";

import {
  getClients,
} from "@/modules/clients/queries";

export async function GET() {
  try {
    const { company, db } =
      await getActiveTenant("clients.read");

    const clients =
      await getClients(company.id, db);

    return Response.json(clients);
  } catch (error) {
    console.error(
      "Error getting clients:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudieron obtener los clientes.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function POST(
  request: Request
) {
  try {
    const { company, db } =
      await getActiveTenant("clients.create");

    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    if (!name) {
      return Response.json(
        {
          error:
            "El nombre del cliente es obligatorio.",
        },
        { status: 400 }
      );
    }

    const client =
      await createClient({
        companyId: company.id,
        name,
        legalName:
          typeof body.legalName ===
          "string"
            ? body.legalName
            : undefined,
        taxId:
          typeof body.taxId === "string"
            ? body.taxId
            : undefined,
        email:
          typeof body.email === "string"
            ? body.email
            : undefined,
        phone:
          typeof body.phone === "string"
            ? body.phone
            : undefined,
        address:
          typeof body.address ===
          "string"
            ? body.address
            : undefined,
        city:
          typeof body.city === "string"
            ? body.city
            : undefined,
        notes:
          typeof body.notes === "string"
            ? body.notes
            : undefined,
      }, db);

    return Response.json(
      client,
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Error creating client:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo crear el cliente.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}