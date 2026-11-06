import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";
import { searchGlobal } from "@/modules/search/queries";

export async function GET(request: Request) {
  const { company, tenant } = await getActiveCompany("dashboard.read");

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchGlobal(company.id, query);

  const permissionByType: Record<string, string> = {
    CLIENT: "clients.read",
    CATALOG_ITEM: "catalog.read",
    RESOURCE: "resources.read",
    PACK: "packs.read",
    QUOTE: "quotes.read",
    OPERATION: "operations.read",
  };


  const moduleByType: Record<string, string> = {
    CLIENT: "clients",
    CATALOG_ITEM: "catalog",
    RESOURCE: "resources",
    PACK: "packs",
    QUOTE: "quotes",
    OPERATION: "operations",
  };

  const filtered = results.filter((result) => {
    const permission = permissionByType[result.type];
    const moduleKey = moduleByType[result.type];
    return (!permission || tenant.permissions.includes(permission)) && (!moduleKey || tenant.enabledModules.includes(moduleKey));
  });

  return NextResponse.json({ results: filtered });
}
