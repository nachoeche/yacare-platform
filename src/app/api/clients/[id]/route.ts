import { getActiveTenant } from "@/modules/companies/get-active-company";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

import {
  deleteClient,
  toggleClientStatus,
  updateClient,
} from "@/modules/clients/actions";

import {
  getClientById,
} from "@/modules/clients/queries";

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

    const { company, db } =
      await getActiveTenant("clients.read");

    const client =
      await getClientById(
        company.id,
        id,
        db
      );

    if (!client) {
      return Response.json(
        {
          error:
            "Cliente no encontrado.",
        },
        { status: 404 }
      );
    }

    return Response.json(client);
  } catch (error) {
    console.error(
      "Error getting client:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo obtener el cliente.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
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

    const { company, db } =
      await getActiveTenant("clients.update");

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

    const existingClient =
      await getClientById(
        company.id,
        id,
        db
      );

    if (!existingClient) {
      return Response.json(
        {
          error:
            "Cliente no encontrado.",
        },
        { status: 404 }
      );
    }

    const client =
      await updateClient({
        companyId: company.id,
        clientId: id,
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
        isActive:
          typeof body.isActive ===
          "boolean"
            ? body.isActive
            : existingClient.isActive,
      }, db);

    return Response.json(client);
  } catch (error) {
    console.error(
      "Error updating client:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo actualizar el cliente.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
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

    const { company, db } =
      await getActiveTenant("clients.update");

    const body = await request.json();

    if (
      typeof body.isActive !==
      "boolean"
    ) {
      return Response.json(
        {
          error:
            "El estado es inválido.",
        },
        { status: 400 }
      );
    }

    const existingClient =
      await getClientById(
        company.id,
        id,
        db
      );

    if (!existingClient) {
      return Response.json(
        {
          error:
            "Cliente no encontrado.",
        },
        { status: 404 }
      );
    }

    const client =
      await toggleClientStatus(
        company.id,
        id,
        body.isActive,
        db
      );

    return Response.json(client);
  } catch (error) {
    console.error(
      "Error changing client status:",
      error
    );

    return Response.json(
      {
        error:
          "No se pudo cambiar el estado del cliente.",
      },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext
) {
  try {
    const { id } = await context.params;
    const { company, session, db } = await getActiveTenant("clients.delete");

    const before = await getClientById(company.id, id, db);

    await deleteClient(company.id, id, db);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "Client",
      entityId: id,
      before: before
        ? { id: before.id, name: before.name, legalName: before.legalName }
        : undefined,
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting client:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo eliminar el cliente." },
      { status: 409 }
    );
  }
}
