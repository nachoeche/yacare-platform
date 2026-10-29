"use client";

import { useMemo, useState } from "react";
import { CircleDollarSign, HandCoins, ShieldCheck, XCircle } from "lucide-react";

type ClientOption = { id: string; name: string; legalName: string | null };
type QuoteOption = { id: string; clientId: string; title: string; status: string; currency: string; finalPrice: string | number | null };
type OperationOption = { id: string; clientId: string | null; quoteId: string | null; name: string; status: string };

type Payment = {
  id: string;
  clientId: string;
  quoteId: string | null;
  operationId: string | null;
  type: "DEPOSIT" | "PARTIAL" | "FULL" | "FREIGHT" | "OTHER";
  status: "REGISTERED" | "VOIDED";
  amount: string | number;
  currency: string;
  receivedAt: string;
  method: string | null;
  reference: string | null;
  notes: string | null;
  clientNameSnapshot: string;
  quoteTitleSnapshot: string | null;
  operationNameSnapshot: string | null;
  voidedAt: string | null;
  voidReason: string | null;
};

type Guarantee = {
  id: string;
  clientId: string;
  quoteId: string | null;
  operationId: string | null;
  status: "RECEIVED" | "REFUNDED" | "PARTIALLY_RETAINED" | "RETAINED";
  amount: string | number;
  retainedAmount: string | number;
  currency: string;
  receivedAt: string;
  method: string | null;
  reference: string | null;
  notes: string | null;
  clientNameSnapshot: string;
  quoteTitleSnapshot: string | null;
  operationNameSnapshot: string | null;
  resolvedAt: string | null;
  resolutionNotes: string | null;
};

type Props = {
  initialPayments: Payment[];
  initialGuarantees: Guarantee[];
  clients: ClientOption[];
  quotes: QuoteOption[];
  operations: OperationOption[];
};

type Totals = Record<string, number>;

const paymentTypeLabel: Record<Payment["type"], string> = {
  DEPOSIT: "Seña",
  PARTIAL: "Pago parcial",
  FULL: "Pago total",
  FREIGHT: "Flete",
  OTHER: "Otro",
};

const guaranteeStatusLabel: Record<Guarantee["status"], string> = {
  RECEIVED: "Recibida",
  REFUNDED: "Reintegrada",
  PARTIALLY_RETAINED: "Retenida parcialmente",
  RETAINED: "Retenida",
};

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-slate-400";
const primaryButtonClass = "rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50";

function isoToday() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}

function dateText(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-AR").format(new Date(value));
}

function totalsByCurrency(rows: Array<{ amount: string | number; currency: string }>): Totals {
  return rows.reduce<Totals>((acc, row) => {
    acc[row.currency] = (acc[row.currency] ?? 0) + Number(row.amount);
    return acc;
  }, {});
}

function MoneyTotals({ totals }: { totals: Totals }) {
  const entries = Object.entries(totals);
  if (!entries.length) return <span className="text-slate-500">Sin movimientos</span>;
  return <div className="space-y-1">{entries.map(([currency, amount]) => <div key={currency}>{money(amount, currency)}</div>)}</div>;
}

function Field({ label, children, wide = false }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return <label className={wide ? "md:col-span-2" : ""}><span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>{children}</label>;
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onMouseDown={(e) => { if (e.currentTarget === e.target) onClose(); }}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between gap-4"><h2 className="text-lg font-semibold text-slate-950">{title}</h2><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><XCircle className="h-5 w-5" /></button></div>
        {children}
      </div>
    </div>
  );
}

function emptyCommercialForm() {
  return { clientId: "", quoteId: "", operationId: "", amount: "", currency: "ARS", receivedAt: isoToday(), method: "TRANSFER", reference: "", notes: "" };
}

export function PaymentsClient({ initialPayments, initialGuarantees, clients, quotes, operations }: Props) {
  const [tab, setTab] = useState<"payments" | "guarantees">("payments");
  const [payments, setPayments] = useState(initialPayments);
  const [guarantees, setGuarantees] = useState(initialGuarantees);
  const [paymentModal, setPaymentModal] = useState(false);
  const [guaranteeModal, setGuaranteeModal] = useState(false);
  const [voidTarget, setVoidTarget] = useState<Payment | null>(null);
  const [resolveTarget, setResolveTarget] = useState<Guarantee | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [paymentForm, setPaymentForm] = useState({ ...emptyCommercialForm(), type: "DEPOSIT" as Payment["type"] });
  const [guaranteeForm, setGuaranteeForm] = useState(emptyCommercialForm());
  const [voidReason, setVoidReason] = useState("");
  const [resolution, setResolution] = useState<{ status: "REFUNDED" | "PARTIALLY_RETAINED" | "RETAINED"; retainedAmount: string; notes: string }>({ status: "REFUNDED", retainedAmount: "", notes: "" });

  const activePayments = payments.filter((p) => p.status === "REGISTERED");
  const commercialTotals = totalsByCurrency(activePayments);
  const heldGuarantees = guarantees.filter((g) => g.status === "RECEIVED");
  const heldTotals = totalsByCurrency(heldGuarantees);
  const retainedTotals = guarantees.reduce<Totals>((acc, g) => {
    const value = Number(g.retainedAmount);
    if (value > 0) acc[g.currency] = (acc[g.currency] ?? 0) + value;
    return acc;
  }, {});

  const q = search.trim().toLowerCase();
  const filteredPayments = useMemo(() => payments.filter((p) => !q || [p.clientNameSnapshot, p.quoteTitleSnapshot, p.operationNameSnapshot, p.reference, paymentTypeLabel[p.type]].some((x) => x?.toLowerCase().includes(q))), [payments, q]);
  const filteredGuarantees = useMemo(() => guarantees.filter((g) => !q || [g.clientNameSnapshot, g.quoteTitleSnapshot, g.operationNameSnapshot, g.reference, guaranteeStatusLabel[g.status]].some((x) => x?.toLowerCase().includes(q))), [guarantees, q]);

  function clientQuotes(clientId: string) { return quotes.filter((q) => q.clientId === clientId); }
  function clientOperations(clientId: string) { return operations.filter((o) => !o.clientId || o.clientId === clientId); }

  function syncQuoteCurrency<T extends { quoteId: string; currency: string }>(form: T, quoteId: string): T {
    const quote = quotes.find((q) => q.id === quoteId);
    return { ...form, quoteId, currency: quote?.currency ?? form.currency };
  }

  async function savePayment() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/payments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(paymentForm) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "No se pudo registrar el cobro.");
      setPayments((rows) => [body.payment, ...rows]);
      setPaymentModal(false);
      setPaymentForm({ ...emptyCommercialForm(), type: "DEPOSIT" });
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo registrar el cobro."); }
    finally { setBusy(false); }
  }

  async function saveGuarantee() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/guarantees", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(guaranteeForm) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "No se pudo registrar la garantía.");
      setGuarantees((rows) => [body.guarantee, ...rows]);
      setGuaranteeModal(false);
      setGuaranteeForm(emptyCommercialForm());
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo registrar la garantía."); }
    finally { setBusy(false); }
  }

  async function confirmVoid() {
    if (!voidTarget) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/payments/${voidTarget.id}/void`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason: voidReason }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "No se pudo anular el cobro.");
      setPayments((rows) => rows.map((p) => p.id === body.payment.id ? body.payment : p));
      setVoidTarget(null); setVoidReason("");
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo anular el cobro."); }
    finally { setBusy(false); }
  }

  async function confirmResolution() {
    if (!resolveTarget) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/guarantees/${resolveTarget.id}/resolve`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(resolution) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "No se pudo resolver la garantía.");
      setGuarantees((rows) => rows.map((g) => g.id === body.guarantee.id ? body.guarantee : g));
      setResolveTarget(null); setResolution({ status: "REFUNDED", retainedAmount: "", notes: "" });
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo resolver la garantía."); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div><h1 className="text-2xl font-semibold text-slate-950">Cobros y garantías</h1><p className="mt-1 text-sm text-slate-500">Ingresos comerciales y garantías se administran por separado.</p></div>
        <div className="flex flex-wrap gap-2"><button onClick={() => { setMessage(""); setGuaranteeModal(true); }} className={secondaryButtonClass}>Registrar garantía</button><button onClick={() => { setMessage(""); setPaymentModal(true); }} className={primaryButtonClass}>Registrar cobro</button></div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center gap-2 text-sm text-slate-500"><CircleDollarSign className="h-4 w-4"/>Cobros comerciales</div><div className="text-xl font-semibold text-slate-950"><MoneyTotals totals={commercialTotals}/></div></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center gap-2 text-sm text-slate-500"><ShieldCheck className="h-4 w-4"/>Garantías en custodia</div><div className="text-xl font-semibold text-slate-950"><MoneyTotals totals={heldTotals}/></div></div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-3 flex items-center gap-2 text-sm text-slate-500"><HandCoins className="h-4 w-4"/>Garantías retenidas</div><div className="text-xl font-semibold text-slate-950"><MoneyTotals totals={retainedTotals}/></div></div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2"><button onClick={() => setTab("payments")} className={`rounded-lg px-3 py-2 text-sm ${tab === "payments" ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Cobros</button><button onClick={() => setTab("guarantees")} className={`rounded-lg px-3 py-2 text-sm ${tab === "guarantees" ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"}`}>Garantías</button></div>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar cliente, referencia, presupuesto..." className={`${inputClass} md:max-w-sm`}/>
        </div>

        <div className="overflow-x-auto">
          {tab === "payments" ? (
            <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Referencia</th><th className="px-4 py-3 text-right">Importe</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3"></th></tr></thead><tbody className="divide-y divide-slate-100">{filteredPayments.map((p) => <tr key={p.id}><td className="px-4 py-3"><div className="font-medium text-slate-950">{p.clientNameSnapshot}</div><div className="text-xs text-slate-500">{p.quoteTitleSnapshot ?? p.operationNameSnapshot ?? "Sin documento asociado"}</div></td><td className="px-4 py-3">{paymentTypeLabel[p.type]}</td><td className="px-4 py-3">{dateText(p.receivedAt)}</td><td className="px-4 py-3">{p.reference ?? "—"}</td><td className="px-4 py-3 text-right font-medium">{money(Number(p.amount), p.currency)}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${p.status === "VOIDED" ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"}`}>{p.status === "VOIDED" ? "Anulado" : "Registrado"}</span></td><td className="px-4 py-3 text-right">{p.status === "REGISTERED" && <button title="Anular cobro" onClick={() => { setMessage(""); setVoidTarget(p); }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><XCircle className="h-4 w-4"/></button>}</td></tr>)}{!filteredPayments.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">No hay cobros para mostrar.</td></tr>}</tbody></table>
          ) : (
            <table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Fecha</th><th className="px-4 py-3">Referencia</th><th className="px-4 py-3 text-right">Importe</th><th className="px-4 py-3 text-right">Retenido</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3"></th></tr></thead><tbody className="divide-y divide-slate-100">{filteredGuarantees.map((g) => <tr key={g.id}><td className="px-4 py-3"><div className="font-medium text-slate-950">{g.clientNameSnapshot}</div><div className="text-xs text-slate-500">{g.quoteTitleSnapshot ?? g.operationNameSnapshot ?? "Sin documento asociado"}</div></td><td className="px-4 py-3">{dateText(g.receivedAt)}</td><td className="px-4 py-3">{g.reference ?? "—"}</td><td className="px-4 py-3 text-right font-medium">{money(Number(g.amount), g.currency)}</td><td className="px-4 py-3 text-right">{money(Number(g.retainedAmount), g.currency)}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${g.status === "RECEIVED" ? "bg-blue-50 text-blue-700" : g.status === "REFUNDED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{guaranteeStatusLabel[g.status]}</span></td><td className="px-4 py-3 text-right">{g.status === "RECEIVED" && <button onClick={() => { setMessage(""); setResolveTarget(g); }} className={secondaryButtonClass}>Resolver</button>}</td></tr>)}{!filteredGuarantees.length && <tr><td colSpan={7} className="px-4 py-10 text-center text-slate-500">No hay garantías para mostrar.</td></tr>}</tbody></table>
          )}
        </div>
      </div>

      {paymentModal && <Modal title="Registrar cobro" onClose={() => setPaymentModal(false)}><CommercialFields form={paymentForm} setForm={setPaymentForm} clients={clients} quotes={quotes} operations={operations} clientQuotes={clientQuotes} clientOperations={clientOperations} syncQuoteCurrency={syncQuoteCurrency}/><div className="mt-4 grid gap-4 md:grid-cols-2"><Field label="Tipo"><select value={paymentForm.type} onChange={(e)=>setPaymentForm({...paymentForm,type:e.target.value as Payment["type"]})} className={inputClass}>{Object.entries(paymentTypeLabel).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field></div>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setPaymentModal(false)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={savePayment} className={primaryButtonClass}>Registrar cobro</button></div></Modal>}

      {guaranteeModal && <Modal title="Registrar garantía" onClose={() => setGuaranteeModal(false)}><CommercialFields form={guaranteeForm} setForm={setGuaranteeForm} clients={clients} quotes={quotes} operations={operations} clientQuotes={clientQuotes} clientOperations={clientOperations} syncQuoteCurrency={syncQuoteCurrency}/>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setGuaranteeModal(false)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={saveGuarantee} className={primaryButtonClass}>Registrar garantía</button></div></Modal>}

      {voidTarget && <Modal title="Anular cobro" onClose={()=>setVoidTarget(null)}><p className="mb-4 text-sm text-slate-600">El cobro seguirá visible y auditado, pero dejará de computar como ingreso comercial.</p><Field label="Motivo de anulación"><textarea value={voidReason} onChange={(e)=>setVoidReason(e.target.value)} className={`${inputClass} min-h-24`}/></Field>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setVoidTarget(null)} className={secondaryButtonClass}>Volver</button><button disabled={busy} onClick={confirmVoid} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700">Anular cobro</button></div></Modal>}

      {resolveTarget && <Modal title="Resolver garantía" onClose={()=>setResolveTarget(null)}><div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm"><span className="text-slate-500">Garantía:</span> <strong>{money(Number(resolveTarget.amount), resolveTarget.currency)}</strong></div><div className="grid gap-4 md:grid-cols-2"><Field label="Resolución"><select value={resolution.status} onChange={(e)=>setResolution({...resolution,status:e.target.value as typeof resolution.status})} className={inputClass}><option value="REFUNDED">Reintegrada</option><option value="PARTIALLY_RETAINED">Retenida parcialmente</option><option value="RETAINED">Retenida</option></select></Field>{resolution.status === "PARTIALLY_RETAINED" && <Field label="Importe retenido"><input type="number" step="0.01" value={resolution.retainedAmount} onChange={(e)=>setResolution({...resolution,retainedAmount:e.target.value})} className={inputClass}/></Field>}<Field label="Notas de resolución" wide><textarea value={resolution.notes} onChange={(e)=>setResolution({...resolution,notes:e.target.value})} className={`${inputClass} min-h-24`}/></Field></div>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setResolveTarget(null)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={confirmResolution} className={primaryButtonClass}>Confirmar resolución</button></div></Modal>}
    </div>
  );
}

type CommercialForm = ReturnType<typeof emptyCommercialForm> & { type?: Payment["type"] };

function CommercialFields<T extends CommercialForm>({ form, setForm, clients, quotes, operations, clientQuotes, clientOperations, syncQuoteCurrency }: { form: T; setForm: (value: T) => void; clients: ClientOption[]; quotes: QuoteOption[]; operations: OperationOption[]; clientQuotes: (clientId: string) => QuoteOption[]; clientOperations: (clientId: string) => OperationOption[]; syncQuoteCurrency: <F extends { quoteId: string; currency: string }>(form: F, quoteId: string) => F }) {
  const availableQuotes = clientQuotes(form.clientId);
  const availableOperations = clientOperations(form.clientId);
  return <div className="grid gap-4 md:grid-cols-2"><Field label="Cliente"><select value={form.clientId} onChange={(e)=>setForm({...form,clientId:e.target.value,quoteId:"",operationId:""})} className={inputClass}><option value="">Seleccionar...</option>{clients.map((c)=><option key={c.id} value={c.id}>{c.legalName ?? c.name}</option>)}</select></Field><Field label="Presupuesto"><select value={form.quoteId} onChange={(e)=>setForm(syncQuoteCurrency(form,e.target.value))} className={inputClass}><option value="">Sin presupuesto</option>{availableQuotes.map((q)=><option key={q.id} value={q.id}>{q.title} · {q.status}</option>)}</select></Field><Field label="Operación"><select value={form.operationId} onChange={(e)=>{ const operationId=e.target.value; const operation=operations.find((o)=>o.id===operationId); const next={...form,operationId}; setForm(operation?.quoteId ? syncQuoteCurrency(next, operation.quoteId) : next); }} className={inputClass}><option value="">Sin operación</option>{availableOperations.map((o)=><option key={o.id} value={o.id}>{o.name} · {o.status}</option>)}</select></Field><Field label="Importe"><input type="number" min="0" step="0.01" value={form.amount} onChange={(e)=>setForm({...form,amount:e.target.value})} className={inputClass}/></Field><Field label="Moneda"><input value={form.currency} disabled={!!form.quoteId} onChange={(e)=>setForm({...form,currency:e.target.value.toUpperCase()})} className={`${inputClass} disabled:bg-slate-100`}/></Field><Field label="Fecha"><input type="date" value={form.receivedAt} onChange={(e)=>setForm({...form,receivedAt:e.target.value})} className={inputClass}/></Field><Field label="Medio"><select value={form.method} onChange={(e)=>setForm({...form,method:e.target.value})} className={inputClass}><option value="TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="CARD">Tarjeta</option><option value="CHECK">Cheque</option><option value="OTHER">Otro</option></select></Field><Field label="Referencia"><input value={form.reference} onChange={(e)=>setForm({...form,reference:e.target.value})} className={inputClass}/></Field><Field label="Notas" wide><textarea value={form.notes} onChange={(e)=>setForm({...form,notes:e.target.value})} className={`${inputClass} min-h-20`}/></Field></div>;
}
