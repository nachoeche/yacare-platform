import { NextResponse } from "next/server";

import { getActiveCompany } from "@/modules/companies/get-active-company";
import { searchGlobal } from "@/modules/search/queries";

export async function GET(request: Request) {
  const { company } = await getActiveCompany();

  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() ?? "";

  if (query.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const results = await searchGlobal(company.id, query);

  return NextResponse.json({ results });
}
