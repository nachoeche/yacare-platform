import { getClientsProviderRuntime } from "@/modules/clients/providers/runtime";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, route: RouteContext) {
  try {
    const { id } = await route.params;
    const { provider, context } = await getClientsProviderRuntime("clients.read");
    return provider.itemGet(id, context);
  } catch (error) {
    console.error("Error getting client:", error);
    return Response.json(
      { error: "No se pudo obtener el cliente." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function PUT(request: Request, route: RouteContext) {
  try {
    const { id } = await route.params;
    const { provider, context } = await getClientsProviderRuntime("clients.update");
    return provider.itemPut(request, id, context);
  } catch (error) {
    console.error("Error updating client:", error);
    return Response.json(
      { error: "No se pudo actualizar el cliente." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function PATCH(request: Request, route: RouteContext) {
  try {
    const { id } = await route.params;
    const { provider, context } = await getClientsProviderRuntime("clients.update");
    return provider.itemPatch(request, id, context);
  } catch (error) {
    console.error("Error changing client status:", error);
    return Response.json(
      { error: "No se pudo cambiar el estado del cliente." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function DELETE(_request: Request, route: RouteContext) {
  try {
    const { id } = await route.params;
    const { provider, context } = await getClientsProviderRuntime("clients.delete");
    return provider.itemDelete(id, context);
  } catch (error) {
    console.error("Error deleting client:", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "No se pudo eliminar el cliente." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}
