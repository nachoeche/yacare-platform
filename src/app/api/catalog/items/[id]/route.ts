import {
  deleteCatalogItem,
  toggleCatalogItemStatus,
  updateCatalogItem,
} from "@/modules/catalog/actions";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { prisma } from "@/lib/prisma";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

export async function PUT(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { company } = await getActiveCompany("catalog.update");
    const { id } = await context.params;

    const body = await request.json();

    if (!body.name?.trim()) {
      return Response.json(
        { error: "El nombre es obligatorio." },
        { status: 400 }
      );
    }

    if (!["PRODUCT", "SERVICE"].includes(body.type)) {
      return Response.json(
        { error: "El tipo es inválido." },
        { status: 400 }
      );
    }

    const operationalType =
      body.type === "PRODUCT"
        ? body.operationalType
        : undefined;

    if (
      body.type === "PRODUCT" &&
      !["CONSUMABLE", "RETURNABLE", "NON_STOCK"].includes(operationalType)
    ) {
      return Response.json(
        { error: "El comportamiento operativo es inválido." },
        { status: 400 }
      );
    }

    if (
      body.minStock !== undefined &&
      body.minStock !== "" &&
      Number(body.minStock) < 0
    ) {
      return Response.json(
        { error: "El stock mínimo no puede ser negativo." },
        { status: 400 }
      );
    }

    const item = await updateCatalogItem({
      companyId: company.id,
      itemId: id,
      categoryId: body.categoryId,
      type: body.type,
      operationalType,
      name: body.name.trim(),
      description: body.description?.trim(),
      sku: body.sku?.trim(),
      unit: body.unit?.trim(),
      cost:
        body.cost !== undefined && body.cost !== ""
          ? Number(body.cost)
          : undefined,
      price:
        body.price !== undefined && body.price !== ""
          ? Number(body.price)
          : undefined,
      minStock:
        body.minStock !== undefined && body.minStock !== ""
          ? Number(body.minStock)
          : undefined,
      trackStock: Boolean(body.trackStock),
      isActive: Boolean(body.isActive),
    });

    return Response.json(item);
  } catch (error) {
    console.error("Error updating catalog item:", error);

    return Response.json(
      { error: "No se pudo actualizar el ítem." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    const { company } = await getActiveCompany("catalog.update");
    const { id } = await context.params;

    const body = await request.json();

    if (typeof body.isActive !== "boolean") {
      return Response.json(
        { error: "Estado inválido." },
        { status: 400 }
      );
    }

    const item = await toggleCatalogItemStatus(
      company.id,
      id,
      body.isActive
    );

    return Response.json(item);
  } catch (error) {
    console.error("Error updating catalog item status:", error);

    return Response.json(
      { error: "No se pudo actualizar el estado." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { company, session } = await getActiveCompany("catalog.delete");
    const { id } = await context.params;

    const before = await prisma.catalogItem.findFirst({
      where: { id, companyId: company.id },
      select: { id: true, name: true, type: true, sku: true },
    });

    await deleteCatalogItem(company.id, id);

    await recordAuditLogSafe({
      companyId: company.id,
      userId: session.user.id,
      action: AUDIT_ACTIONS.DELETE,
      entityType: "CatalogItem",
      entityId: id,
      before: before ?? undefined,
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Error deleting catalog item:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo eliminar el ítem." },
      { status: 409 }
    );
  }
}
