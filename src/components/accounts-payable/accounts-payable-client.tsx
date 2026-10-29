"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, CircleDollarSign, Clock3, Search, WalletCards } from "lucide-react";

type Status = "PENDING" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELLED";
type Item = {
  id: string;
  supplier: { id: string; legalName: string; tradeName: string | null };
  documentType: string | null;
  documentNumber: string | null;
  description: string;
  issueDate: string;
  dueDate: string | null;
  amount: number;
  paid: number;
  balance: number;
  currency: string;
  status: Status;
  category: { id: string; name: string };
};

const statusLabel: Record<Status, string> = {
  PENDING: "Pendiente",
  PARTIAL: "Parcial",
  PAID: "Pagado",
  OVERDUE: "Vencido",
  CANCELLED: "Cancelado",
};

const statusClass: Record<Status, string> = {
  PENDING: "bg-amber-50 text-amber-700 ring-amber-200",
  PARTIAL: "bg-blue-50 text-blue-700 ring-blue-200",
  PAID: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  OVERDUE: "bg-red-50 text-red-700 ring-red-200",
  CANCELLED: "bg-slate-100 text-slate-600 ring-slate-200",
};

function money(value: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}
function date(value: string | null) {
  return value ? new Intl.DateTimeFormat("es-AR").format(new Date(value)) : "—";
}

export function AccountsPayableClient({ initialItems }: { initialItems: Item[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<Status | "ALL">("ALL");

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialItems.filter((item) => {
      if (status !== "ALL" && item.status !== status) return false;
      if (!q) return true;
      return `${item.supplier.legalName} ${item.supplier.tradeName ?? ""} ${item.documentType ?? ""} ${item.documentNumber ?? ""} ${item.description}`.toLowerCase().includes(q);
    });
  }, [initialItems, query, status]);

  const totals = useMemo(() => {
    const byCurrency: Record<string, { total: number; paid: number; balance: number; overdue: number }> = {};
    for (const item of initialItems) {
      if (item.status === "CANCELLED") continue;
      byCurrency[item.currency] ??= { total: 0, paid: 0, balance: 0, overdue: 0 };
      byCurrency[item.currency].total += item.amount;
      byCurrency[item.currency].paid += item.paid;
      byCurrency[item.currency].balance += item.balance;
      if (item.status === "OVERDUE") byCurrency[item.currency].overdue += item.balance;
    }
    return byCurrency;
  }, [initialItems]);

  const summaryCards = [
    { label: "Comprometido", key: "total" as const, icon: CircleDollarSign },
    { label: "Pagado", key: "paid" as const, icon: WalletCards },
    { label: "Saldo", key: "balance" as const, icon: Clock3 },
    { label: "Vencido", key: "overdue" as const, icon: AlertTriangle },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-slate-500">Administración</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Cuentas por pagar</h1>
        <p className="mt-2 text-sm text-slate-600">Obligaciones con proveedores derivadas de Gastos y sus pagos registrados.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summaryCards.map(({ label, key, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500"><span className="text-sm font-medium">{label}</span><Icon className="h-4 w-4" /></div>
            <div className="mt-3 space-y-0.5 text-2xl font-semibold text-slate-950">
              {Object.entries(totals).length === 0 ? <div>{money(0, "ARS")}</div> : Object.entries(totals).map(([currency, values]) => <div key={currency}>{money(values[key], currency)}</div>)}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar proveedor o documento..." className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-400" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value as Status | "ALL")} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900">
            <option value="ALL">Todos los estados</option>
            <option value="PENDING">Pendiente</option>
            <option value="PARTIAL">Parcial</option>
            <option value="PAID">Pagado</option>
            <option value="OVERDUE">Vencido</option>
            <option value="CANCELLED">Cancelado</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Proveedor</th><th className="px-4 py-3">Documento</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Vencimiento</th><th className="px-4 py-3 text-right">Importe</th><th className="px-4 py-3 text-right">Pagado</th><th className="px-4 py-3 text-right">Saldo</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-4"><div className="font-medium text-slate-950">{item.supplier.tradeName || item.supplier.legalName}</div><div className="text-xs text-slate-500">{item.supplier.legalName}</div></td>
                  <td className="px-4 py-4"><div className="text-slate-900">{[item.documentType, item.documentNumber].filter(Boolean).join(" ") || "Sin comprobante"}</div><div className="max-w-[240px] truncate text-xs text-slate-500">{item.description}</div></td>
                  <td className="px-4 py-4 text-slate-700">{date(item.issueDate)}</td>
                  <td className={`px-4 py-4 ${item.status === "OVERDUE" ? "font-medium text-red-700" : "text-slate-700"}`}>{date(item.dueDate)}</td>
                  <td className="px-4 py-4 text-right font-medium text-slate-900">{money(item.amount, item.currency)}</td>
                  <td className="px-4 py-4 text-right text-slate-700">{money(item.paid, item.currency)}</td>
                  <td className="px-4 py-4 text-right font-semibold text-slate-950">{money(item.balance, item.currency)}</td>
                  <td className="px-4 py-4"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${statusClass[item.status]}`}>{statusLabel[item.status]}</span></td>
                  <td className="px-4 py-4 text-right"><Link href="/dashboard/expenses" className="text-sm font-medium text-slate-700 hover:text-slate-950">Ver gasto</Link></td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={9} className="px-4 py-12 text-center text-slate-500">No hay obligaciones que coincidan con los filtros.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
