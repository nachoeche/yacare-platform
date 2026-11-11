import { timeServerStep } from "@/lib/performance";
import { NextResponse } from "next/server";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getOperationsAgenda } from "@/modules/operations/agenda";

const STATUSES = new Set([
  "DRAFT",
  "PLANNED",
  "IN_PREPARATION",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);

const TYPES = new Set([
  "EVENT",
  "SALE",
  "ORDER",
  "RENTAL",
  "SERVICE",
  "INTERNAL",
  "OTHER",
]);

export async function GET(request: Request) {
  try {
    const { company } = await timeServerStep("agenda.list", "authorization", () => getActiveCompany("agenda.read", "agenda"));
    const url = new URL(request.url);
    const from = parseDate(url.searchParams.get("from"));
    const to = parseDate(url.searchParams.get("to"));

    if (!from || !to || to <= from) {
      return NextResponse.json(
        { error: "El rango de fechas de la agenda no es válido." },
        { status: 400 }
      );
    }

    const status = normalizeFilter(url.searchParams.get("status"));
    const type = normalizeFilter(url.searchParams.get("type"));

    if (status && !STATUSES.has(status)) {
      return NextResponse.json({ error: "Estado inválido." }, { status: 400 });
    }
    if (type && !TYPES.has(type)) {
      return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });
    }

    const events = await timeServerStep("agenda.list", "query", () => getOperationsAgenda(company.id, from, to, {
      status,
      type,
      clientId: normalizeFilter(url.searchParams.get("clientId")),
      responsibleName: normalizeFilter(url.searchParams.get("responsibleName")),
    }));

    return NextResponse.json({ events });
  } catch (error) {
    console.error("GET /api/operations/agenda", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "No se pudo cargar la agenda." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}

function parseDate(value: string | null) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function normalizeFilter(value: string | null) {
  const normalized = value?.trim();
  return normalized && normalized !== "ALL" ? normalized : null;
}
