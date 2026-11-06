"use client";

import { useMemo, useState } from "react";
import { Plus, Search, X } from "lucide-react";

type Entry = {
  id: string;
  clientId: string;
  type: "INVOICE" | "PAYMENT" | "CREDIT" | "DEBIT" | "ADJUSTMENT" | "GUARANTEE";
  amount: string | number;
  currency: string;
  entryDate: string;
  affectsBalance: boolean;
  description?: string | null;
  reference?: string | null;
  balanceAfter: number;
  client: { id: string; name: string; legalName?: string | null };
};

type Client = { id: string; name: string; legalName?: string | null; isActive: boolean };

type Props = { initialEntries: Entry[]; clients: Client[]; canAdjust: boolean };

const labels: Record<Entry["type"], string> = {
  INVOICE: "Factura",
  PAYMENT: "Cobro",
  CREDIT: "Crédito",
  DEBIT: "Débito",
  ADJUSTMENT: "Ajuste",
  GUARANTEE: "Garantía",
};

function money(value: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));
}

export function CurrentAccountsClient({ initialEntries, clients, canAdjust }: Props) {
  const [entries, setEntries] = useState(initialEntries);
  const [clientId, setClientId] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ clientId: "", type: "DEBIT", amount: "", currency: "ARS", entryDate: new Date().toISOString().slice(0, 10), description: "", reference: "" });

  const filtered = useMemo(() => entries.filter((entry) => {
    if (clientId !== "all" && entry.clientId !== clientId) return false;
    const haystack = `${entry.client.name} ${entry.client.legalName ?? ""} ${entry.description ?? ""} ${entry.reference ?? ""} ${labels[entry.type]}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase());
  }), [entries, clientId, query]);

  const balances = useMemo(() => {
    const result = new Map<string, number>();
    const source = clientId === "all" ? entries : entries.filter((entry) => entry.clientId === clientId);
    for (const entry of source) {
      if (!entry.affectsBalance) continue;
      result.set(entry.currency, (result.get(entry.currency) ?? 0) + Number(entry.amount));
    }
    return [...result.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [entries, clientId]);

  const guarantees = useMemo(() => {
    const result = new Map<string, number>();
    const source = clientId === "all" ? entries : entries.filter((entry) => entry.clientId === clientId);
    for (const entry of source) {
      if (entry.type !== "GUARANTEE") continue;
      result.set(entry.currency, (result.get(entry.currency) ?? 0) + Number(entry.amount));
    }
    return [...result.entries()].filter(([, value]) => value !== 0);
  }, [entries, clientId]);

  async function refresh() {
    const response = await fetch("/api/current-accounts", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "No se pudo actualizar la cuenta corriente.");
    setEntries(data.entries);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/current-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo registrar el movimiento.");
      await refresh();
      setOpen(false);
      setForm({ clientId: "", type: "DEBIT", amount: "", currency: "ARS", entryDate: new Date().toISOString().slice(0, 10), description: "", reference: "" });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar el movimiento.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Cuenta corriente</h1>
          <p className="mt-1 text-sm text-slate-500">Ledger auditable por cliente. El saldo se reconstruye desde movimientos.</p>
        </div>
        {canAdjust && <button onClick={() => setOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"><Plus className="h-4 w-4"/>Movimiento manual</button>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-sm text-slate-500">Saldo comercial</div>
          <div className="mt-2 space-y-1 text-xl font-semibold text-slate-950">
            {balances.length ? balances.map(([currency, value]) => <div key={currency}>{money(value, currency)}</div>) : <div>$ 0</div>}
          </div>
          <p className="mt-2 text-xs text-slate-500">Facturas, cobros, créditos, débitos y ajustes.</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-sm text-slate-500">Garantías registradas</div>
          <div className="mt-2 space-y-1 text-xl font-semibold text-slate-950">
            {guarantees.length ? guarantees.map(([currency, value]) => <div key={currency}>{money(value, currency)}</div>) : <div>$ 0</div>}
          </div>
          <p className="mt-2 text-xs text-slate-500">Se muestran en el ledger pero no modifican el saldo comercial.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row">
          <div className="relative flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400"/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Buscar cliente, referencia o descripción" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"/></div>
          <select value={clientId} onChange={(e)=>setClientId(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400">
            <option value="all">Todos los clientes</option>
            {clients.map((client)=><option key={client.id} value={client.id}>{client.legalName ?? client.name}</option>)}
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Detalle</th><th className="px-4 py-3 text-right">Movimiento</th><th className="px-4 py-3 text-right">Saldo</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((entry)=><tr key={entry.id} className="hover:bg-slate-50/70"><td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(entry.entryDate)}</td><td className="px-4 py-3 font-medium text-slate-900">{entry.client.legalName ?? entry.client.name}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{labels[entry.type]}</span>{!entry.affectsBalance && <span className="ml-2 text-xs text-slate-400">No impacta saldo</span>}</td><td className="px-4 py-3 text-slate-600"><div>{entry.description ?? "-"}</div>{entry.reference && <div className="text-xs text-slate-400">Ref. {entry.reference}</div>}</td><td className={`whitespace-nowrap px-4 py-3 text-right font-medium ${Number(entry.amount) < 0 ? "text-emerald-700" : "text-slate-900"}`}>{money(Number(entry.amount), entry.currency)}</td><td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-950">{entry.affectsBalance ? money(Number(entry.balanceAfter), entry.currency) : "—"}</td></tr>)}
              {!filtered.length && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500">No hay movimientos para mostrar.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {open && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(e)=>{ if(e.currentTarget===e.target) setOpen(false); }}><div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b border-slate-200 px-6 py-4"><div><h2 className="font-semibold text-slate-950">Movimiento manual</h2><p className="text-sm text-slate-500">Crédito, débito o ajuste auditable.</p></div><button onClick={()=>setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-4 w-4"/></button></div><form onSubmit={submit} className="space-y-4 p-6">
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm text-slate-700">Cliente<select required value={form.clientId} onChange={(e)=>setForm({...form,clientId:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"><option value="">Seleccionar</option>{clients.filter(c=>c.isActive).map(c=><option key={c.id} value={c.id}>{c.legalName ?? c.name}</option>)}</select></label><label className="text-sm text-slate-700">Tipo<select value={form.type} onChange={(e)=>setForm({...form,type:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"><option value="DEBIT">Débito</option><option value="CREDIT">Crédito</option><option value="ADJUSTMENT">Ajuste</option></select></label></div>
        <div className="grid gap-4 sm:grid-cols-3"><label className="text-sm text-slate-700">Importe<input required type="number" step="0.01" value={form.amount} onChange={(e)=>setForm({...form,amount:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><label className="text-sm text-slate-700">Moneda<input required value={form.currency} onChange={(e)=>setForm({...form,currency:e.target.value.toUpperCase()})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label><label className="text-sm text-slate-700">Fecha<input required type="date" value={form.entryDate} onChange={(e)=>setForm({...form,entryDate:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label></div>
        <label className="block text-sm text-slate-700">Motivo / descripción<input required value={form.description} onChange={(e)=>setForm({...form,description:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label>
        <label className="block text-sm text-slate-700">Referencia<input value={form.reference} onChange={(e)=>setForm({...form,reference:e.target.value})} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"/></label>
        {form.type === "ADJUSTMENT" && <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800">En Ajuste el importe conserva su signo: positivo aumenta deuda y negativo la reduce.</p>}
        {error && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
        <div className="flex justify-end gap-2"><button type="button" onClick={()=>setOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm">Cancelar</button><button disabled={saving} className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{saving ? "Guardando..." : "Registrar"}</button></div>
      </form></div></div>}
    </div>
  );
}
