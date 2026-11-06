import { getClientsProviderRuntime } from "@/modules/clients/providers/runtime";

export async function GET() {
  try {
    const { provider, context } = await getClientsProviderRuntime("clients.read");
    return provider.collectionGet(context);
  } catch (error) {
    console.error("Error getting clients:", error);
    return Response.json(
      { error: "No se pudieron obtener los clientes." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { provider, context } = await getClientsProviderRuntime("clients.create");
    return provider.collectionPost(request, context);
  } catch (error) {
    console.error("Error creating client:", error);
    return Response.json(
      { error: "No se pudo crear el cliente." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}
