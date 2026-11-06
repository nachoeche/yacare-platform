import { prisma } from "@/lib/prisma";
import { getStockManagementItems } from "@/modules/stock/queries";
import { buildProfitabilityReport } from "@/modules/profitability/service";
import type { ReportGroup, ReportingDateRange } from "./types";

const n = (value: unknown) => Number(value ?? 0);
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

function dateFilter(range: ReportingDateRange) {
  if (!range.from && !range.to) return undefined;
  return {
    ...(range.from ? { gte: range.from } : {}),
    ...(range.to ? { lte: range.to } : {}),
  };
}

function sumByCurrency<T>(rows: T[], currency: (row: T) => string, amount: (row: T) => number) {
  const map = new Map<string, number>();
  for (const row of rows) map.set(currency(row), round((map.get(currency(row)) ?? 0) + amount(row)));
  return [...map.entries()].map(([currencyCode, total]) => ({ currency: currencyCode, total }));
}

export function allowedReportingGroups(permissions: readonly string[]): ReportGroup[] {
  const result: ReportGroup[] = [];
  if (permissions.includes("quotes.read")) result.push("commercial");
  if (permissions.includes("operations.read")) result.push("operations");
  if (permissions.includes("inventory.read")) result.push("inventory");
  if (permissions.some((p) => ["invoices.read", "expenses.read", "current_accounts.read"].includes(p))) result.push("finance");
  if (permissions.includes("profitability.read")) result.push("profitability");
  return result;
}

export async function buildCommercialReport(companyId: string, range: ReportingDateRange) {
  const quotes = await prisma.quote.findMany({
    where: { companyId, ...(dateFilter(range) ? { createdAt: dateFilter(range) } : {}) },
    select: { id: true, title: true, status: true, currency: true, finalPrice: true, createdAt: true, client: { select: { name: true, legalName: true } } },
    orderBy: { createdAt: "desc" },
  });
  const byStatus = new Map<string, number>();
  for (const quote of quotes) byStatus.set(quote.status, (byStatus.get(quote.status) ?? 0) + 1);
  const totalsByCurrency = sumByCurrency(quotes, (q) => q.currency, (q) => n(q.finalPrice));
  const clients = new Map<string, { client: string; quotes: number; amountByCurrency: Map<string, number> }>();
  for (const q of quotes) {
    const name = q.client.legalName ?? q.client.name;
    const current = clients.get(name) ?? { client: name, quotes: 0, amountByCurrency: new Map<string, number>() };
    current.quotes += 1;
    current.amountByCurrency.set(q.currency, round((current.amountByCurrency.get(q.currency) ?? 0) + n(q.finalPrice)));
    clients.set(name, current);
  }
  return {
    group: "commercial" as const,
    summary: { quoteCount: quotes.length, byStatus: [...byStatus.entries()].map(([status, count]) => ({ status, count })), totalsByCurrency },
    topClients: [...clients.values()].map((c) => ({ client: c.client, quotes: c.quotes, totals: [...c.amountByCurrency.entries()].map(([currency, total]) => ({ currency, total })) })).sort((a, b) => b.quotes - a.quotes).slice(0, 20),
    rows: quotes.map((q) => ({ id: q.id, date: q.createdAt.toISOString(), client: q.client.legalName ?? q.client.name, title: q.title, status: q.status, currency: q.currency, amount: n(q.finalPrice) })),
  };
}

export async function buildOperationsReport(companyId: string, range: ReportingDateRange) {
  const operations = await prisma.operation.findMany({
    where: { companyId, ...(range.from || range.to ? { OR: [{ startsAt: { ...(range.from ? { gte: range.from } : {}), ...(range.to ? { lte: range.to } : {}) } }, { startsAt: null, createdAt: { ...(range.from ? { gte: range.from } : {}), ...(range.to ? { lte: range.to } : {}) } }] } : {}) },
    select: { id: true, name: true, type: true, status: true, logisticsStatus: true, startsAt: true, endsAt: true, createdAt: true, responsibleName: true, client: { select: { name: true, legalName: true } } },
    orderBy: [{ startsAt: "desc" }, { createdAt: "desc" }],
  });
  const byStatus = new Map<string, number>();
  const byType = new Map<string, number>();
  for (const op of operations) { byStatus.set(op.status, (byStatus.get(op.status) ?? 0) + 1); byType.set(op.type, (byType.get(op.type) ?? 0) + 1); }
  return {
    group: "operations" as const,
    summary: { operationCount: operations.length, byStatus: [...byStatus.entries()].map(([status, count]) => ({ status, count })), byType: [...byType.entries()].map(([type, count]) => ({ type, count })) },
    rows: operations.map((op) => ({ id: op.id, date: (op.startsAt ?? op.createdAt).toISOString(), name: op.name, client: op.client?.legalName ?? op.client?.name ?? "Sin cliente", type: op.type, status: op.status, logisticsStatus: op.logisticsStatus, responsible: op.responsibleName ?? "", startsAt: op.startsAt?.toISOString() ?? null, endsAt: op.endsAt?.toISOString() ?? null })),
  };
}

export async function buildInventoryReport(companyId: string) {
  const items = await getStockManagementItems(companyId);
  const byStatus = new Map<string, number>();
  for (const item of items) byStatus.set(item.status, (byStatus.get(item.status) ?? 0) + 1);
  return {
    group: "inventory" as const,
    summary: { productCount: items.length, physicalStock: round(items.reduce((s, i) => s + i.physicalStock, 0)), reserved: round(items.reduce((s, i) => s + i.reserved, 0)), available: round(items.reduce((s, i) => s + i.available, 0)), missing: round(items.reduce((s, i) => s + i.missing, 0)), byStatus: [...byStatus.entries()].map(([status, count]) => ({ status, count })) },
    rows: items.map((i) => ({ id: i.id, product: i.name, sku: i.sku ?? "", category: i.category?.name ?? "", operationalType: i.operationalType ?? "", physicalStock: i.physicalStock, reserved: i.reserved, available: i.available, minStock: i.minStock, missing: i.missing, status: i.status })),
  };
}

export async function buildFinanceReport(companyId: string, permissions: readonly string[], range: ReportingDateRange) {
  const result: Record<string, unknown> = { group: "finance" as const };
  if (permissions.includes("invoices.read")) {
    const invoices = await prisma.invoice.findMany({ where: { companyId, ...(dateFilter(range) ? { createdAt: dateFilter(range) } : {}) }, select: { id: true, number: true, status: true, currency: true, totalAmount: true, issueDate: true, dueDate: true, createdAt: true, clientNameSnapshot: true }, orderBy: { createdAt: "desc" } });
    result.invoices = { totalsByCurrency: sumByCurrency(invoices.filter((i) => i.status !== "CANCELLED"), (i) => i.currency, (i) => n(i.totalAmount)), rows: invoices.map((i) => ({ id: i.id, date: (i.issueDate ?? i.createdAt).toISOString(), number: i.number, client: i.clientNameSnapshot, status: i.status, currency: i.currency, amount: n(i.totalAmount), dueDate: i.dueDate?.toISOString() ?? null })) };
  }
  if (permissions.includes("expenses.read")) {
    const expenses = await prisma.expense.findMany({ where: { companyId, ...(dateFilter(range) ? { issueDate: dateFilter(range) } : {}) }, select: { id: true, description: true, status: true, currency: true, totalAmount: true, issueDate: true, dueDate: true, supplier: { select: { legalName: true, tradeName: true } }, payments: { select: { amount: true } } }, orderBy: { issueDate: "desc" } });
    result.expenses = { totalsByCurrency: sumByCurrency(expenses.filter((e) => e.status !== "CANCELLED"), (e) => e.currency, (e) => n(e.totalAmount)), rows: expenses.map((e) => { const paid = round(e.payments.reduce((s, p) => s + n(p.amount), 0)); return { id: e.id, date: e.issueDate.toISOString(), description: e.description, supplier: e.supplier?.legalName ?? e.supplier?.tradeName ?? "", status: e.status, currency: e.currency, amount: n(e.totalAmount), paid, balance: round(n(e.totalAmount) - paid), dueDate: e.dueDate?.toISOString() ?? null }; }) };
  }
  if (permissions.includes("current_accounts.read")) {
    const entries = await prisma.accountEntry.findMany({ where: { companyId, affectsBalance: true, ...(dateFilter(range) ? { entryDate: dateFilter(range) } : {}) }, select: { id: true, type: true, amount: true, currency: true, entryDate: true, description: true, reference: true, client: { select: { name: true, legalName: true } } }, orderBy: { entryDate: "desc" } });
    result.currentAccounts = { balancesByCurrency: sumByCurrency(entries, (e) => e.currency, (e) => n(e.amount)), rows: entries.map((e) => ({ id: e.id, date: e.entryDate.toISOString(), client: e.client.legalName ?? e.client.name, type: e.type, description: e.description ?? "", reference: e.reference ?? "", currency: e.currency, amount: n(e.amount) })) };
  }
  return result;
}

export async function buildReport(group: ReportGroup, companyId: string, permissions: readonly string[], range: ReportingDateRange) {
  switch (group) {
    case "commercial": return buildCommercialReport(companyId, range);
    case "operations": return buildOperationsReport(companyId, range);
    case "inventory": return buildInventoryReport(companyId);
    case "finance": return buildFinanceReport(companyId, permissions, range);
    case "profitability": return { group: "profitability" as const, report: await buildProfitabilityReport(companyId, range) };
  }
}
