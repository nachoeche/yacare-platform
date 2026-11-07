import { prisma } from "@/lib/prisma";
import { getStockManagementItems } from "@/modules/stock/queries";
import { DASHBOARD_WIDGETS, type WidgetId } from "./catalog";

const ACTIVE_STATUSES = ["PLANNED", "IN_PREPARATION", "IN_PROGRESS"] as const;
const money = (amount: number) => new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(amount);

async function quotesMonth(companyId: string) {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const quotes = await prisma.quote.findMany({ where: { companyId, createdAt: { gte: from } }, select: { finalPrice: true } });
  return { kind: "metric" as const, value: money(quotes.reduce((sum, q) => sum + Number(q.finalPrice ?? 0), 0)), note: "Presupuestado este mes" };
}
async function activeClients(companyId: string) {
  return { kind: "metric" as const, value: String(await prisma.client.count({ where: { companyId, isActive: true } })), note: "Clientes habilitados" };
}
async function activeProducts(companyId: string) {
  return { kind: "metric" as const, value: String(await prisma.catalogItem.count({ where: { companyId, isActive: true, type: "PRODUCT" } })), note: "Productos del catálogo" };
}
async function activeOperations(companyId: string) {
  return { kind: "metric" as const, value: String(await prisma.operation.count({ where: { companyId, status: { in: [...ACTIVE_STATUSES] } } })), note: "En planificación o ejecución" };
}
async function stockStatus(companyId: string) {
  const items = await getStockManagementItems(companyId);
  return { kind: "stock" as const, rows: [
    { label: "En stock", count: items.filter((item) => item.status === "IN_STOCK").length, tone: "success" },
    { label: "Stock bajo", count: items.filter((item) => item.status === "LOW_STOCK").length, tone: "warning" },
    { label: "Sin stock", count: items.filter((item) => item.status === "OUT_OF_STOCK").length, tone: "danger" },
    { label: "Faltantes", count: items.filter((item) => item.status === "SHORTAGE").length, tone: "danger" },
  ] };
}
async function recentQuotes(companyId: string) {
  const rows = await prisma.quote.findMany({ where: { companyId }, select: { id: true, title: true, status: true, client: { select: { name: true } } }, orderBy: { createdAt: "desc" }, take: 5 });
  return { kind: "list" as const, rows: rows.map((row) => ({ id: row.id, title: row.title, subtitle: `${row.client.name} · ${row.status}`, href: `/dashboard/quotes/${row.id}` })) };
}
async function upcomingOperations(companyId: string) {
  const rows = await prisma.operation.findMany({ where: { companyId, startsAt: { gte: new Date() }, status: { in: [...ACTIVE_STATUSES] } }, select: { id: true, name: true, startsAt: true, client: { select: { name: true } } }, orderBy: { startsAt: "asc" }, take: 5 });
  return { kind: "list" as const, rows: rows.map((row) => ({ id: row.id, title: row.name, subtitle: `${row.client?.name ?? "Sin cliente"} · ${row.startsAt?.toLocaleDateString("es-AR") ?? "Sin fecha"}`, href: `/dashboard/operations/${row.id}` })) };
}
async function quotesTrend(companyId: string) {
  const from = new Date(); from.setUTCHours(0, 0, 0, 0); from.setUTCDate(from.getUTCDate() - 29);
  const rows = await prisma.quote.findMany({ where: { companyId, createdAt: { gte: from } }, select: { createdAt: true, finalPrice: true } });
  const perDay = new Map<string, number>();
  for (const row of rows) {
    const day = row.createdAt.toISOString().slice(0, 10);
    perDay.set(day, (perDay.get(day) ?? 0) + Number(row.finalPrice ?? 0));
  }
  return { kind: "trend" as const, rows: Array.from({ length: 30 }, (_, i) => {
    const day = new Date(from); day.setUTCDate(from.getUTCDate() + i);
    const key = day.toISOString().slice(0, 10);
    return { date: key, amount: perDay.get(key) ?? 0 };
  }) };
}

const providers = { quotesMonth, activeClients, activeProducts, activeOperations, stockStatus, recentQuotes, upcomingOperations, quotesTrend };
export async function getWidgetData(id: WidgetId, companyId: string) {
  const widget = DASHBOARD_WIDGETS.find((entry) => entry.id === id);
  if (!widget) throw new Error("Widget inexistente.");
  return providers[widget.dataProvider](companyId);
}
export type WidgetData = Awaited<ReturnType<typeof getWidgetData>>;
