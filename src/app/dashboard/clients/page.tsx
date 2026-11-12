import { getClientsProviderRuntime } from "@/modules/clients/providers/runtime";

import { listSearch, type ListFilterInput } from "@/lib/list-filters";
import { parsePage } from "@/lib/server-pagination";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<ListFilterInput> }) {
  const { provider, context } = await getClientsProviderRuntime("clients.read");
  const filters = await searchParams;
  return provider.renderPage(context, parsePage(filters), listSearch(filters));
}
