"use client";

import { useMemo, useState, type ReactNode } from "react";
import { FileText, Pencil, Plus, Receipt, Send, Trash2, XCircle, Landmark, CircleDollarSign } from "lucide-react";

type InvoiceStatus = "DRAFT" | "ISSUED" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";
type ClientOption = { id: string; name: string; legalName: string | null };
type QuoteOption = { id: string; clientId: string; title: string; status: string; currency: string; finalPrice: string | number | null };
type OperationOption = { id: string; clientId: string | null; quoteId: string | null; name: string; status: string };
type CurrencyOption = { id: string; code: string; name: string; symbol: string | null; isBase: boolean };
type InvoiceItem = { id?: string; description: string; quantity: string | number; unitPrice: string | number; lineTotal?: string | number };
type Invoice = {
  id: string;
  clientId: string;
  quoteId: string | null;
  operationId: string | null;
  number: string;
  status: InvoiceStatus;
  currency: string;
  totalAmount: string | number;
  paidAmount: string | number;
  balance: string | number;
  issueDate: string | null;
  dueDate: string | null;
  notes: string | null;
  clientNameSnapshot: string;
  quoteTitleSnapshot: string | null;
  operationNameSnapshot: string | null;
  cancellationReason: string | null;
  items: InvoiceItem[];
};

type Props = {
  initialInvoices: Invoice[];
  clients: ClientOption[];
  quotes: QuoteOption[];
  operations: OperationOption[];
  currencies: CurrencyOption[];
};

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus:border-slate-400";
const primaryButtonClass = "rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50";

const statusLabel: Record<InvoiceStatus, string> = {
  DRAFT: "Borrador",
  ISSUED: "Emitida",
  PARTIALLY_PAID: "Pago parcial",
  PAID: "Pagada",
  CANCELLED: "Cancelada",
};

function money(value: string | number, currency: string) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(value));
}

function dateText(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-AR").format(new Date(value));
}

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function emptyForm() {
  return {
    clientId: "",
    quoteId: "",
    operationId: "",
    currency: "ARS",
    dueDate: "",
    notes: "",
    items: [{ description: "", quantity: "1", unitPrice: "" }] as InvoiceItem[],
  };
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4" onMouseDown={(e)=>{if(e.currentTarget===e.target)onClose();}}><div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2><button onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><XCircle className="h-5 w-5"/></button></div>{children}</div></div>;
}

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return <label className={wide ? "md:col-span-2" : ""}><span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>{children}</label>;
}

export function InvoicesClient({ initialInvoices, clients, quotes, operations, currencies }: Props) {
  const [invoices, setInvoices] = useState(initialInvoices);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | InvoiceStatus>("ALL");
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [cancelTarget, setCancelTarget] = useState<Invoice | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [paymentTarget, setPaymentTarget] = useState<Invoice | null>(null);
  const [paymentForm, setPaymentForm] = useState({ amount: "", type: "PARTIAL", receivedAt: today(), method: "TRANSFER", reference: "", notes: "" });
  const [arcaNotice, setArcaNotice] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = useMemo(() => invoices.filter((invoice) => {
    const matchesStatus = status === "ALL" || invoice.status === status;
    const matchesSearch = !q || [invoice.number, invoice.clientNameSnapshot, invoice.quoteTitleSnapshot, invoice.operationNameSnapshot].some((value) => value?.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  }), [invoices, q, status]);

  const financialSummary = invoices.reduce<Record<string,{issued:number;paid:number;balance:number}>>((acc, invoice) => {
    if (invoice.status === "DRAFT" || invoice.status === "CANCELLED") return acc;
    const row = acc[invoice.currency] ?? { issued: 0, paid: 0, balance: 0 };
    row.issued += Number(invoice.totalAmount);
    row.paid += Number(invoice.paidAmount);
    row.balance += Number(invoice.balance);
    acc[invoice.currency] = row;
    return acc;
  }, {});

  const financialEntries = Object.entries(financialSummary) as Array<[string, { issued: number; paid: number; balance: number }]>;

  async function reload() {
    const res = await fetch("/api/invoices", { cache: "no-store" });
    const body = await res.json();
    if (res.ok) setInvoices(body.invoices);
  }

  function openNew() {
    setEditing(null); setForm(emptyForm()); setMessage(""); setShowForm(true);
  }

  function openEdit(invoice: Invoice) {
    setEditing(invoice);
    setForm({
      clientId: invoice.clientId,
      quoteId: invoice.quoteId ?? "",
      operationId: invoice.operationId ?? "",
      currency: invoice.currency,
      dueDate: invoice.dueDate ? invoice.dueDate.slice(0,10) : "",
      notes: invoice.notes ?? "",
      items: invoice.items.map((item)=>({ description:item.description, quantity:String(item.quantity), unitPrice:String(item.unitPrice) })),
    });
    setMessage(""); setShowForm(true);
  }

  function availableQuotes(clientId: string) { return quotes.filter((x)=>x.clientId===clientId); }
  function availableOperations(clientId: string) { return operations.filter((x)=>!x.clientId || x.clientId===clientId); }

  function setQuote(quoteId: string) {
    const quote = quotes.find((x)=>x.id===quoteId);
    setForm({...form, quoteId, currency: quote?.currency ?? form.currency});
  }

  function setOperation(operationId: string) {
    const operation = operations.find((x)=>x.id===operationId);
    const quote = operation?.quoteId ? quotes.find((x)=>x.id===operation.quoteId) : null;
    setForm({...form, operationId, quoteId: operation?.quoteId ?? form.quoteId, currency: quote?.currency ?? form.currency});
  }

  function updateItem(index: number, key: "description" | "quantity" | "unitPrice", value: string) {
    const items = [...form.items]; items[index] = {...items[index], [key]: value}; setForm({...form, items});
  }

  async function saveInvoice() {
    setBusy(true); setMessage("");
    try {
      const endpoint = editing ? `/api/invoices/${editing.id}` : "/api/invoices";
      const res = await fetch(endpoint, { method: editing ? "PUT" : "POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(form) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "No se pudo guardar la factura.");
      await reload(); setShowForm(false); setEditing(null);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Error inesperado."); }
    finally { setBusy(false); }
  }

  async function issue(invoice: Invoice) {
    setBusy(true); setMessage("");
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/issue`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({issueDate:today()}) });
      const body = await res.json(); if(!res.ok) throw new Error(body.error ?? "No se pudo emitir."); await reload();
    } catch(e){ setMessage(e instanceof Error ? e.message : "Error inesperado."); }
    finally{ setBusy(false); }
  }

  async function remove(invoice: Invoice) {
    setBusy(true); setMessage("");
    try { const res=await fetch(`/api/invoices/${invoice.id}`,{method:"DELETE"}); const body=await res.json(); if(!res.ok)throw new Error(body.error??"No se pudo eliminar."); await reload(); }
    catch(e){setMessage(e instanceof Error?e.message:"Error inesperado.");} finally{setBusy(false);}
  }

  async function confirmCancel() {
    if(!cancelTarget)return; setBusy(true); setMessage("");
    try { const res=await fetch(`/api/invoices/${cancelTarget.id}/cancel`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reason:cancelReason})}); const body=await res.json(); if(!res.ok)throw new Error(body.error??"No se pudo cancelar."); await reload(); setCancelTarget(null); setCancelReason(""); }
    catch(e){setMessage(e instanceof Error?e.message:"Error inesperado.");} finally{setBusy(false);}
  }

  function openPayment(invoice: Invoice) {
    setPaymentTarget(invoice); setPaymentForm({ amount:String(invoice.balance), type:Number(invoice.paidAmount)>0?"FULL":"PARTIAL", receivedAt:today(), method:"TRANSFER", reference:"", notes:"" }); setMessage("");
  }

  async function registerPayment() {
    if(!paymentTarget)return; setBusy(true); setMessage("");
    try {
      const res=await fetch("/api/payments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        invoiceId:paymentTarget.id, clientId:paymentTarget.clientId, quoteId:paymentTarget.quoteId, operationId:paymentTarget.operationId,
        currency:paymentTarget.currency, ...paymentForm,
      })});
      const body=await res.json(); if(!res.ok)throw new Error(body.error??"No se pudo registrar el cobro."); await reload(); setPaymentTarget(null);
    } catch(e){setMessage(e instanceof Error?e.message:"Error inesperado.");} finally{setBusy(false);}
  }

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div><h1 className="text-2xl font-semibold text-slate-950">Facturación administrativa</h1><p className="mt-1 text-sm text-slate-500">Documentos administrativos internos. La emisión fiscal ARCA se integrará en una épica posterior.</p></div><button onClick={openNew} className={primaryButtonClass}><span className="flex items-center gap-2"><Plus className="h-4 w-4"/>Nueva factura</span></button></div>

    {arcaNotice && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{arcaNotice}</div>}
    {message && !showForm && !cancelTarget && !paymentTarget && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>}

    <div className="grid gap-4 md:grid-cols-3">
      <Metric icon={<FileText className="h-5 w-5"/>} label="Facturado" values={financialEntries.map(([currency,row])=>money(row.issued,currency))} note="Facturas emitidas por moneda"/>
      <Metric icon={<CircleDollarSign className="h-5 w-5"/>} label="Cobrado" values={financialEntries.map(([currency,row])=>money(row.paid,currency))} note="Cobros vinculados a facturas"/>
      <Metric icon={<Landmark className="h-5 w-5"/>} label="Saldo" values={financialEntries.map(([currency,row])=>money(row.balance,currency))} note="Importe menos cobros registrados"/>
    </div>

    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row"><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Buscar factura, cliente, presupuesto..." className={`${inputClass} md:max-w-sm`}/><select value={status} onChange={(e)=>setStatus(e.target.value as typeof status)} className={`${inputClass} md:max-w-52`}><option value="ALL">Todos los estados</option>{Object.entries(statusLabel).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
      <div className="overflow-x-auto"><table className="w-full min-w-[1150px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Documento</th><th className="px-4 py-3">Cliente</th><th className="px-4 py-3">Emisión</th><th className="px-4 py-3">Vencimiento</th><th className="px-4 py-3">Importe</th><th className="px-4 py-3">Cobrado</th><th className="px-4 py-3">Saldo</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Acciones</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((invoice)=><tr key={invoice.id} className="hover:bg-slate-50/60"><td className="px-4 py-3 font-medium">{invoice.number}<div className="text-xs font-normal text-slate-500">{invoice.quoteTitleSnapshot ?? invoice.operationNameSnapshot ?? "Administrativa"}</div></td><td className="px-4 py-3">{invoice.clientNameSnapshot}</td><td className="px-4 py-3">{dateText(invoice.issueDate)}</td><td className="px-4 py-3">{dateText(invoice.dueDate)}</td><td className="px-4 py-3">{money(invoice.totalAmount,invoice.currency)}</td><td className="px-4 py-3">{money(invoice.paidAmount,invoice.currency)}</td><td className="px-4 py-3 font-medium">{money(invoice.balance,invoice.currency)}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium">{statusLabel[invoice.status]}</span></td><td className="px-4 py-3"><div className="flex flex-wrap gap-1">
        {invoice.status==="DRAFT" && <><IconButton title="Editar" onClick={()=>openEdit(invoice)}><Pencil className="h-4 w-4"/></IconButton><IconButton title="Emitir" onClick={()=>issue(invoice)}><Send className="h-4 w-4"/></IconButton><IconButton title="Eliminar" onClick={()=>remove(invoice)}><Trash2 className="h-4 w-4"/></IconButton></>}
        {(invoice.status==="ISSUED"||invoice.status==="PARTIALLY_PAID") && <IconButton title="Registrar cobro" onClick={()=>openPayment(invoice)}><Receipt className="h-4 w-4"/></IconButton>}
        {invoice.status!=="CANCELLED" && invoice.status!=="PAID" && <IconButton title="Cancelar" onClick={()=>{setCancelTarget(invoice);setCancelReason("");setMessage("");}}><XCircle className="h-4 w-4"/></IconButton>}
        <button onClick={()=>setArcaNotice(`ARCA · ${invoice.number}: integración fiscal pendiente. Este botón no ejecuta ninguna emisión ni consulta externa.`)} className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100">ARCA</button>
      </div></td></tr>)}{filtered.length===0&&<tr><td colSpan={9} className="px-4 py-10 text-center text-slate-500">No hay facturas para mostrar.</td></tr>}</tbody></table></div>
    </div>

    {showForm && <Modal title={editing?`Editar ${editing.number}`:"Nueva factura administrativa"} onClose={()=>setShowForm(false)}><div className="grid gap-4 md:grid-cols-2"><Field label="Cliente"><select value={form.clientId} onChange={(e)=>setForm({...form,clientId:e.target.value,quoteId:"",operationId:""})} className={inputClass}><option value="">Seleccionar...</option>{clients.map((c)=><option key={c.id} value={c.id}>{c.legalName??c.name}</option>)}</select></Field><Field label="Presupuesto"><select value={form.quoteId} onChange={(e)=>setQuote(e.target.value)} className={inputClass}><option value="">Sin presupuesto</option>{availableQuotes(form.clientId).map((q)=><option key={q.id} value={q.id}>{q.title} · {q.status}</option>)}</select></Field><Field label="Operación"><select value={form.operationId} onChange={(e)=>setOperation(e.target.value)} className={inputClass}><option value="">Sin operación</option>{availableOperations(form.clientId).map((o)=><option key={o.id} value={o.id}>{o.name} · {o.status}</option>)}</select></Field><Field label="Moneda"><select value={form.currency} disabled={!!form.quoteId} onChange={(e)=>setForm({...form,currency:e.target.value})} className={`${inputClass} disabled:bg-slate-100`}>{currencies.map((currency)=><option key={currency.id} value={currency.code}>{currency.code} · {currency.name}</option>)}</select></Field><Field label="Vencimiento"><input type="date" value={form.dueDate} onChange={(e)=>setForm({...form,dueDate:e.target.value})} className={inputClass}/></Field><Field label="Notas"><input value={form.notes} onChange={(e)=>setForm({...form,notes:e.target.value})} className={inputClass}/></Field></div>
      <div className="mt-6"><div className="mb-2 flex items-center justify-between"><h3 className="text-sm font-semibold">Ítems</h3><button onClick={()=>setForm({...form,items:[...form.items,{description:"",quantity:"1",unitPrice:""}]})} className={secondaryButtonClass}>Agregar ítem</button></div><div className="space-y-3">{form.items.map((item,index)=><div key={index} className="grid gap-2 rounded-xl border border-slate-200 p-3 md:grid-cols-[1fr_110px_140px_40px]"><input placeholder="Descripción" value={item.description} onChange={(e)=>updateItem(index,"description",e.target.value)} className={inputClass}/><input type="number" min="0" step="0.001" value={item.quantity} onChange={(e)=>updateItem(index,"quantity",e.target.value)} className={inputClass}/><input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e)=>updateItem(index,"unitPrice",e.target.value)} className={inputClass}/><button disabled={form.items.length===1} onClick={()=>setForm({...form,items:form.items.filter((_,i)=>i!==index)})} className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-30"><Trash2 className="h-4 w-4"/></button></div>)}</div></div>
      {message&&<p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setShowForm(false)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={saveInvoice} className={primaryButtonClass}>Guardar borrador</button></div></Modal>}

    {cancelTarget && <Modal title={`Cancelar ${cancelTarget.number}`} onClose={()=>setCancelTarget(null)}><p className="mb-4 text-sm text-slate-600">La factura seguirá visible para preservar trazabilidad. Si posee cobros vigentes, primero deben anularse.</p><Field label="Motivo"><textarea value={cancelReason} onChange={(e)=>setCancelReason(e.target.value)} className={`${inputClass} min-h-24`}/></Field>{message&&<p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setCancelTarget(null)} className={secondaryButtonClass}>Volver</button><button disabled={busy} onClick={confirmCancel} className="rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white">Cancelar factura</button></div></Modal>}

    {paymentTarget && <Modal title={`Registrar cobro · ${paymentTarget.number}`} onClose={()=>setPaymentTarget(null)}><div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm"><div>Total: <strong>{money(paymentTarget.totalAmount,paymentTarget.currency)}</strong></div><div>Saldo: <strong>{money(paymentTarget.balance,paymentTarget.currency)}</strong></div></div><div className="grid gap-4 md:grid-cols-2"><Field label="Tipo"><select value={paymentForm.type} onChange={(e)=>setPaymentForm({...paymentForm,type:e.target.value})} className={inputClass}><option value="DEPOSIT">Seña</option><option value="PARTIAL">Pago parcial</option><option value="FULL">Pago total</option><option value="FREIGHT">Flete</option><option value="OTHER">Otro</option></select></Field><Field label="Importe"><input type="number" step="0.01" value={paymentForm.amount} onChange={(e)=>setPaymentForm({...paymentForm,amount:e.target.value})} className={inputClass}/></Field><Field label="Fecha"><input type="date" value={paymentForm.receivedAt} onChange={(e)=>setPaymentForm({...paymentForm,receivedAt:e.target.value})} className={inputClass}/></Field><Field label="Medio"><select value={paymentForm.method} onChange={(e)=>setPaymentForm({...paymentForm,method:e.target.value})} className={inputClass}><option value="TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="CARD">Tarjeta</option><option value="CHECK">Cheque</option><option value="OTHER">Otro</option></select></Field><Field label="Referencia"><input value={paymentForm.reference} onChange={(e)=>setPaymentForm({...paymentForm,reference:e.target.value})} className={inputClass}/></Field><Field label="Notas"><input value={paymentForm.notes} onChange={(e)=>setPaymentForm({...paymentForm,notes:e.target.value})} className={inputClass}/></Field></div>{message&&<p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setPaymentTarget(null)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={registerPayment} className={primaryButtonClass}>Registrar cobro</button></div></Modal>}
  </div>;
}

function Metric({icon,label,values,note}:{icon:ReactNode;label:string;values:string[];note:string}){return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2 text-slate-500">{icon}<span className="text-xs font-medium uppercase tracking-wide">{label}</span></div><div className="mt-3 space-y-1 text-xl font-semibold text-slate-950">{values.length?values.map((value)=><div key={value}>{value}</div>):<div>—</div>}</div><div className="mt-1 text-xs text-slate-500">{note}</div></div>}
function IconButton({title,onClick,children}:{title:string;onClick:()=>void;children:ReactNode}){return <button title={title} onClick={onClick} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50">{children}</button>}
