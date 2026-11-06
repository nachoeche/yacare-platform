import { getClientsProviderRuntime } from "@/modules/clients/providers/runtime";

export default async function ClientsPage() {
  const { provider, context } = await getClientsProviderRuntime("clients.read");
  return provider.renderPage(context);
}
