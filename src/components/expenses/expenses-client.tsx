"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CalendarClock, CircleDollarSign, FileText, Pencil, Plus, ReceiptText, Search, Tags, X, XCircle } from "lucide-react";

type Subcategory = { id: string; name: string; isActive: boolean };
type Category = { id: string; name: string; isActive: boolean; subcategories: Subcategory[] };
type Supplier = { id: string; legalName: string; tradeName?: string | null };
type Operation = { id: string; name: string; startsAt?: string | null; status: string };
type CurrencyOption = { id: string; code: string; name: string; symbol?: string | null; isBase: boolean };
type Payment = { id: string; amount: string | number; paymentDate: string; method?: string | null; reference?: string | null; notes?: string | null };
type Expense = {
  id: string;
  description: string;
  categoryId: string;
  subcategoryId?: string | null;
  supplierId?: string | null;
  operationId?: string | null;
  documentType?: string | null;
  documentNumber?: string | null;
  receiptFileName?: string | null;
  receiptUrl?: string | null;
  issueDate: string;
  dueDate?: string | null;
  totalAmount: string | number;
  currency: string;
  profitabilityType: "DIRECT" | "LOGISTICS" | "EXCLUDED";
  status: "PENDING" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";
  notes?: string | null;
  cancellationReason?: string | null;
  category: Category;
  subcategory?: Subcategory | null;
  supplier?: Supplier | null;
  operation?: { id: string; name: string } | null;
  payments: Payment[];
  paidAmount: number;
  balance: number;
  overdue: boolean;
};
type Recurring = {
  id: string;
  name: string;
  description?: string | null;
  categoryId: string;
  subcategoryId?: string | null;
  supplierId?: string | null;
  operationId?: string | null;
  amount: string | number;
  currency: string;
  profitabilityType: "DIRECT" | "LOGISTICS" | "EXCLUDED";
  frequency: "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY";
  interval: number;
  startDate: string;
  nextOccurrenceAt: string;
  endDate?: string | null;
  dueDays: number;
  documentType?: string | null;
  notes?: string | null;
  isActive: boolean;
  category: Category;
  subcategory?: Subcategory | null;
  supplier?: Supplier | null;
  operation?: { id: string; name: string } | null;
  _count: { generatedExpenses: number };
};

type ExpenseForm = {
  description: string; categoryId: string; subcategoryId: string; supplierId: string; operationId: string;
  documentType: string; documentNumber: string; receiptFileName: string; receiptUrl: string;
  issueDate: string; dueDate: string; totalAmount: string; currency: string; profitabilityType: Expense["profitabilityType"]; notes: string;
};
type RecurringForm = {
  name: string; description: string; categoryId: string; subcategoryId: string; supplierId: string; operationId: string;
  amount: string; currency: string; profitabilityType: Expense["profitabilityType"]; frequency: Recurring["frequency"]; interval: string; startDate: string; endDate: string;
  dueDays: string; documentType: string; notes: string;
};

const isoToday = () => new Date().toISOString().slice(0, 10);
const emptyExpense = (): ExpenseForm => ({ description: "", categoryId: "", subcategoryId: "", supplierId: "", operationId: "", documentType: "", documentNumber: "", receiptFileName: "", receiptUrl: "", issueDate: isoToday(), dueDate: "", totalAmount: "", currency: "ARS", profitabilityType: "DIRECT", notes: "" });
const emptyRecurring = (): RecurringForm => ({ name: "", description: "", categoryId: "", subcategoryId: "", supplierId: "", operationId: "", amount: "", currency: "ARS", profitabilityType: "DIRECT", frequency: "MONTHLY", interval: "1", startDate: isoToday(), endDate: "", dueDays: "0", documentType: "", notes: "" });
const money = (value: number, currency = "ARS") => new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
const dateText = (value?: string | null) => value ? new Intl.DateTimeFormat("es-AR").format(new Date(value)) : "—";

const statusText: Record<Expense["status"], string> = { PENDING: "Pendiente", PARTIALLY_PAID: "Parcial", PAID: "Pagado", CANCELLED: "Anulado" };
const frequencyText: Record<Recurring["frequency"], string> = { WEEKLY: "Semanal", MONTHLY: "Mensual", QUARTERLY: "Trimestral", YEARLY: "Anual" };
const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-slate-400";
const primaryButtonClass = "rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50";
const secondaryButtonClass = "rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50";


export function ExpensesClient({ initialExpenses, initialRecurring, initialCategories, suppliers, operations, currencies }: { initialExpenses: Expense[]; initialRecurring: Recurring[]; initialCategories: Category[]; suppliers: Supplier[]; operations: Operation[]; currencies: CurrencyOption[] }) {
  const [tab, setTab] = useState<"expenses" | "recurring" | "categories">("expenses");
  const [expenses, setExpenses] = useState(initialExpenses);
  const [recurring, setRecurring] = useState(initialRecurring);
  const [categories, setCategories] = useState(initialCategories);
  const [query, setQuery] = useState("");
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(emptyExpense());
  const [recurringOpen, setRecurringOpen] = useState(false);
  const [editingRecurring, setEditingRecurring] = useState<Recurring | null>(null);
  const [recurringForm, setRecurringForm] = useState<RecurringForm>(emptyRecurring());
  const [paymentExpense, setPaymentExpense] = useState<Expense | null>(null);
  const [payment, setPayment] = useState({ amount: "", paymentDate: isoToday(), method: "TRANSFER", reference: "", notes: "" });
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Expense | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [subcategoryCategoryId, setSubcategoryCategoryId] = useState("");
  const [subcategoryName, setSubcategoryName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter((e) => `${e.description} ${e.documentNumber ?? ""} ${e.supplier?.legalName ?? ""} ${e.category.name}`.toLowerCase().includes(q));
  }, [expenses, query]);

  const totalsByCurrency = useMemo(() => expenses.filter((e) => e.status !== "CANCELLED").reduce<Record<string, { total: number; paid: number; balance: number; overdue: number }>>((acc, e) => {
    const currency = e.currency || "ARS";
    const current = acc[currency] ?? { total: 0, paid: 0, balance: 0, overdue: 0 };
    current.total += Number(e.totalAmount);
    current.paid += e.paidAmount;
    current.balance += e.balance;
    current.overdue += e.overdue ? e.balance : 0;
    acc[currency] = current;
    return acc;
  }, {}), [expenses]);

  const metricValues = (key: "total" | "paid" | "balance" | "overdue") => {
    const entries = Object.entries(totalsByCurrency).sort(([a], [b]) => a.localeCompare(b));
    return entries.length ? entries.map(([currency, values]) => money(values[key], currency)) : [money(0, currencies.find((item) => item.isBase)?.code ?? "ARS")];
  };

  async function refreshAll() {
    const [e, r, c] = await Promise.all([fetch("/api/expenses"), fetch("/api/expenses/recurring"), fetch("/api/expenses/categories")]);
    if (e.ok) setExpenses((await e.json()).expenses);
    if (r.ok) setRecurring((await r.json()).recurring);
    if (c.ok) setCategories((await c.json()).categories);
  }

  function openExpense(expense?: Expense) {
    setEditing(expense ?? null);
    setMessage("");
    setExpenseForm(expense ? {
      description: expense.description, categoryId: expense.categoryId, subcategoryId: expense.subcategoryId ?? "", supplierId: expense.supplierId ?? "", operationId: expense.operationId ?? "",
      documentType: expense.documentType ?? "", documentNumber: expense.documentNumber ?? "", receiptFileName: expense.receiptFileName ?? "", receiptUrl: expense.receiptUrl ?? "",
      issueDate: expense.issueDate.slice(0,10), dueDate: expense.dueDate?.slice(0,10) ?? "", totalAmount: String(expense.totalAmount), currency: expense.currency, profitabilityType: expense.profitabilityType, notes: expense.notes ?? ""
    } : emptyExpense());
    setExpenseOpen(true);
  }

  async function saveExpense() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(editing ? `/api/expenses/${editing.id}` : "/api/expenses", { method: editing ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(expenseForm) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "No se pudo guardar el gasto.");
      await refreshAll(); setExpenseOpen(false);
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo guardar el gasto."); } finally { setBusy(false); }
  }

  async function savePayment() {
    if (!paymentExpense) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/expenses/${paymentExpense.id}/payments`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payment) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "No se pudo registrar el pago.");
      await refreshAll(); setPaymentExpense(null);
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo registrar el pago."); } finally { setBusy(false); }
  }

  async function confirmCancelExpense() {
    if (!cancelTarget || !cancelReason.trim()) return;
    setBusy(true);
    const response = await fetch(`/api/expenses/${cancelTarget.id}/cancel`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ reason: cancelReason }) });
    const data = await response.json();
    if (!response.ok) alert(data.error || "No se pudo anular el gasto.");
    else { await refreshAll(); setCancelTarget(null); setCancelReason(""); }
    setBusy(false);
  }

  async function toggleRecurring(recurringExpense: Recurring) {
    const response = await fetch(`/api/expenses/recurring/${recurringExpense.id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ isActive: !recurringExpense.isActive }) });
    const data = await response.json();
    if (!response.ok) alert(data.error || "No se pudo actualizar la recurrencia."); else await refreshAll();
  }

  function openRecurring(item?: Recurring) {
    setEditingRecurring(item ?? null);
    setMessage("");
    setRecurringForm(item ? {
      name: item.name, description: item.description ?? "", categoryId: item.categoryId, subcategoryId: item.subcategoryId ?? "", supplierId: item.supplierId ?? "", operationId: item.operationId ?? "",
      amount: String(item.amount), currency: item.currency, profitabilityType: item.profitabilityType, frequency: item.frequency, interval: String(item.interval), startDate: item.startDate.slice(0,10), endDate: item.endDate?.slice(0,10) ?? "", dueDays: String(item.dueDays), documentType: item.documentType ?? "", notes: item.notes ?? ""
    } : emptyRecurring());
    setRecurringOpen(true);
  }

  async function saveRecurring() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch(editingRecurring ? `/api/expenses/recurring/${editingRecurring.id}` : "/api/expenses/recurring", { method: editingRecurring ? "PUT" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(recurringForm) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "No se pudo crear el gasto recurrente.");
      await refreshAll(); setRecurringOpen(false);
    } catch (error) { setMessage(error instanceof Error ? error.message : "No se pudo crear el gasto recurrente."); } finally { setBusy(false); }
  }

  async function generateRecurring(id: string) {
    setBusy(true);
    const response = await fetch(`/api/expenses/recurring/${id}/generate`, { method: "POST" });
    const data = await response.json();
    if (!response.ok) alert(data.error || "No se pudo generar el gasto."); else await refreshAll();
    setBusy(false);
  }

  async function createCategory() {
    const response = await fetch("/api/expenses/categories", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: categoryName }) });
    const data = await response.json(); if (!response.ok) return alert(data.error || "No se pudo crear la categoría.");
    setCategoryName(""); await refreshAll();
  }
  async function createSubcategory() {
    const response = await fetch("/api/expenses/subcategories", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ categoryId: subcategoryCategoryId, name: subcategoryName }) });
    const data = await response.json(); if (!response.ok) return alert(data.error || "No se pudo crear la subcategoría.");
    setSubcategoryName(""); await refreshAll();
  }

  const availableSubcategories = categories.find((c) => c.id === expenseForm.categoryId)?.subcategories ?? [];
  const recurringSubs = categories.find((c) => c.id === recurringForm.categoryId)?.subcategories ?? [];

  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><h1 className="text-2xl font-semibold text-slate-950">Gastos</h1><p className="mt-1 text-sm text-slate-500">Gastos, vencimientos, pagos parciales y recurrencias.</p></div>
      <div className="flex gap-2">
        {tab === "expenses" && <button onClick={() => openExpense()} className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white"><Plus className="mr-2 inline h-4 w-4"/>Nuevo gasto</button>}
        {tab === "recurring" && <button onClick={() => openRecurring()} className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white"><Plus className="mr-2 inline h-4 w-4"/>Nuevo recurrente</button>}
        {tab === "categories" && <button onClick={() => setCategoryOpen(true)} className="rounded-xl bg-slate-950 px-4 py-2 text-sm font-medium text-white"><Plus className="mr-2 inline h-4 w-4"/>Administrar</button>}
      </div>
    </div>

    <div className="flex gap-2 rounded-xl bg-slate-100 p-1 w-fit">
      <Tab active={tab === "expenses"} onClick={() => setTab("expenses")} icon={<ReceiptText className="h-4 w-4"/>}>Gastos</Tab>
      <Tab active={tab === "recurring"} onClick={() => setTab("recurring")} icon={<CalendarClock className="h-4 w-4"/>}>Recurrentes</Tab>
      <Tab active={tab === "categories"} onClick={() => setTab("categories")} icon={<Tags className="h-4 w-4"/>}>Categorías</Tab>
    </div>

    {tab === "expenses" && <>
      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Total" values={metricValues("total")} icon={<FileText className="h-5 w-5"/>}/><Metric label="Pagado" values={metricValues("paid")} icon={<CircleDollarSign className="h-5 w-5"/>}/><Metric label="Saldo" values={metricValues("balance")} icon={<ReceiptText className="h-5 w-5"/>}/><Metric label="Vencido" values={metricValues("overdue")} icon={<CalendarClock className="h-5 w-5"/>}/>
      </div>
      <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar gasto, comprobante, proveedor o categoría" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-slate-400"/></div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Gasto</th><th className="px-4 py-3">Categoría</th><th className="px-4 py-3">Vencimiento</th><th className="px-4 py-3 text-right">Importe</th><th className="px-4 py-3 text-right">Pagado</th><th className="px-4 py-3 text-right">Saldo</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3"></th></tr></thead><tbody className="divide-y divide-slate-100">
          {filtered.map((e) => <tr key={e.id} className="text-slate-700"><td className="px-4 py-3"><div className="font-medium text-slate-950">{e.description}</div><div className="text-xs text-slate-500">{e.supplier?.legalName ?? "Sin proveedor"}{e.documentNumber ? ` · ${e.documentNumber}` : ""}{e.operation ? ` · ${e.operation.name}` : ""}</div></td><td className="px-4 py-3">{e.category.name}{e.subcategory ? ` / ${e.subcategory.name}` : ""}</td><td className="px-4 py-3">{dateText(e.dueDate)}</td><td className="px-4 py-3 text-right">{money(Number(e.totalAmount), e.currency)}</td><td className="px-4 py-3 text-right">{money(e.paidAmount, e.currency)}</td><td className="px-4 py-3 text-right font-medium">{money(e.balance, e.currency)}</td><td className="px-4 py-3"><span className={`rounded-full px-2 py-1 text-xs font-medium ${e.status === "PAID" ? "bg-emerald-50 text-emerald-700" : e.status === "CANCELLED" ? "bg-red-50 text-red-700" : e.overdue ? "bg-red-50 text-red-700" : e.status === "PARTIALLY_PAID" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-700"}`}>{e.overdue && e.status !== "CANCELLED" ? "Vencido" : statusText[e.status]}</span></td><td className="px-4 py-3"><div className="flex justify-end gap-1">{e.status !== "CANCELLED" && <button title="Editar" onClick={() => openExpense(e)} className="rounded-lg p-2 hover:bg-slate-100"><Pencil className="h-4 w-4"/></button>}{e.status !== "PAID" && e.status !== "CANCELLED" && <button title="Registrar pago" onClick={() => { setPaymentExpense(e); setPayment({ amount: String(e.balance), paymentDate: isoToday(), method: "TRANSFER", reference: "", notes: "" }); }} className="rounded-lg p-2 hover:bg-slate-100"><CircleDollarSign className="h-4 w-4"/></button>}{e.status !== "CANCELLED" && <button title="Anular" onClick={() => { setCancelTarget(e); setCancelReason(""); }} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><XCircle className="h-4 w-4"/></button>}</div></td></tr>)}
          {!filtered.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-500">No hay gastos para mostrar.</td></tr>}
        </tbody></table></div>
      </div>
    </>}

    {tab === "recurring" && <div className="grid gap-4 lg:grid-cols-2">{recurring.map((r) => <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex justify-between gap-4"><div><div className="font-semibold text-slate-950">{r.name}</div><div className="mt-1 text-sm text-slate-500">{r.category.name} · {frequencyText[r.frequency]}{r.interval > 1 ? ` cada ${r.interval}` : ""}</div></div><span className={`h-fit rounded-full px-2 py-1 text-xs font-medium ${r.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{r.isActive ? "Activo" : "Inactivo"}</span></div><div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><div className="text-slate-500">Importe</div><div className="font-medium text-slate-900">{money(Number(r.amount), r.currency)}</div></div><div><div className="text-slate-500">Próxima ocurrencia</div><div className="font-medium text-slate-900">{dateText(r.nextOccurrenceAt)}</div></div><div><div className="text-slate-500">Proveedor</div><div>{r.supplier?.legalName ?? "—"}</div></div><div><div className="text-slate-500">Generados</div><div>{r._count.generatedExpenses}</div></div></div><div className="mt-4 flex flex-wrap gap-2"><button onClick={() => openRecurring(r)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><Pencil className="mr-1 inline h-4 w-4"/>Editar</button>{r.isActive && <button disabled={busy} onClick={() => generateRecurring(r.id)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">Generar próximo gasto</button>}<button onClick={() => toggleRecurring(r)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">{r.isActive ? "Inactivar" : "Activar"}</button></div></div>)}{!recurring.length && <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500 lg:col-span-2">No hay gastos recurrentes.</div>}</div>}

    {tab === "categories" && <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{categories.map((c) => <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5"><div className="font-semibold text-slate-950">{c.name}</div><div className="mt-3 flex flex-wrap gap-2">{c.subcategories.map((s) => <span key={s.id} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700">{s.name}</span>)}{!c.subcategories.length && <span className="text-sm text-slate-400">Sin subcategorías</span>}</div></div>)}{!categories.length && <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">Creá la primera categoría.</div>}</div>}

    {expenseOpen && <Modal title={editing ? "Editar gasto" : "Nuevo gasto"} onClose={() => setExpenseOpen(false)}><div className="grid gap-4 md:grid-cols-2"><Field label="Descripción"><input value={expenseForm.description} onChange={(e) => setExpenseForm({...expenseForm, description:e.target.value})} className={inputClass}/></Field><Field label="Importe"><input type="number" step="0.01" value={expenseForm.totalAmount} onChange={(e) => setExpenseForm({...expenseForm,totalAmount:e.target.value})} className={inputClass}/></Field><Field label="Moneda"><select value={expenseForm.currency} onChange={(e)=>setExpenseForm({...expenseForm,currency:e.target.value})} className={inputClass}>{currencies.map((currency)=><option key={currency.id} value={currency.code}>{currency.code} · {currency.name}</option>)}</select></Field><Field label="Impacto en rentabilidad"><select value={expenseForm.profitabilityType} onChange={(e)=>setExpenseForm({...expenseForm,profitabilityType:e.target.value as Expense["profitabilityType"]})} className={inputClass}><option value="DIRECT">Gasto directo</option><option value="LOGISTICS">Logística</option><option value="EXCLUDED">Excluir de rentabilidad</option></select></Field><Field label="Categoría"><select value={expenseForm.categoryId} onChange={(e)=>setExpenseForm({...expenseForm,categoryId:e.target.value,subcategoryId:""})} className={inputClass}><option value="">Seleccionar</option>{categories.filter(c=>c.isActive).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Subcategoría"><select value={expenseForm.subcategoryId} onChange={(e)=>setExpenseForm({...expenseForm,subcategoryId:e.target.value})} className={inputClass}><option value="">Sin subcategoría</option>{availableSubcategories.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="Proveedor"><select value={expenseForm.supplierId} onChange={(e)=>setExpenseForm({...expenseForm,supplierId:e.target.value})} className={inputClass}><option value="">Sin proveedor</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.tradeName || s.legalName}</option>)}</select></Field><Field label="Operación"><select value={expenseForm.operationId} onChange={(e)=>setExpenseForm({...expenseForm,operationId:e.target.value})} className={inputClass}><option value="">Sin operación</option>{operations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></Field><Field label="Fecha"><input type="date" value={expenseForm.issueDate} onChange={(e)=>setExpenseForm({...expenseForm,issueDate:e.target.value})} className={inputClass}/></Field><Field label="Vencimiento"><input type="date" value={expenseForm.dueDate} onChange={(e)=>setExpenseForm({...expenseForm,dueDate:e.target.value})} className={inputClass}/></Field><Field label="Tipo de comprobante"><input value={expenseForm.documentType} onChange={(e)=>setExpenseForm({...expenseForm,documentType:e.target.value})} className={inputClass} placeholder="Factura, ticket..."/></Field><Field label="Número"><input value={expenseForm.documentNumber} onChange={(e)=>setExpenseForm({...expenseForm,documentNumber:e.target.value})} className={inputClass}/></Field><Field label="Archivo / referencia"><input value={expenseForm.receiptFileName} onChange={(e)=>setExpenseForm({...expenseForm,receiptFileName:e.target.value})} className={inputClass} placeholder="factura-001.pdf"/></Field><Field label="URL del comprobante"><input value={expenseForm.receiptUrl} onChange={(e)=>setExpenseForm({...expenseForm,receiptUrl:e.target.value})} className={inputClass} placeholder="https://..."/></Field><Field label="Notas" wide><textarea value={expenseForm.notes} onChange={(e)=>setExpenseForm({...expenseForm,notes:e.target.value})} className={`${inputClass} min-h-20`}/></Field></div>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setExpenseOpen(false)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={saveExpense} className={primaryButtonClass}>Guardar</button></div></Modal>}

    {recurringOpen && <Modal title={editingRecurring ? "Editar gasto recurrente" : "Nuevo gasto recurrente"} onClose={()=>setRecurringOpen(false)}><div className="grid gap-4 md:grid-cols-2"><Field label="Nombre"><input value={recurringForm.name} onChange={(e)=>setRecurringForm({...recurringForm,name:e.target.value})} className={inputClass}/></Field><Field label="Importe"><input type="number" step="0.01" value={recurringForm.amount} onChange={(e)=>setRecurringForm({...recurringForm,amount:e.target.value})} className={inputClass}/></Field><Field label="Moneda"><select value={recurringForm.currency} onChange={(e)=>setRecurringForm({...recurringForm,currency:e.target.value})} className={inputClass}>{currencies.map((currency)=><option key={currency.id} value={currency.code}>{currency.code} · {currency.name}</option>)}</select></Field><Field label="Impacto en rentabilidad"><select value={recurringForm.profitabilityType} onChange={(e)=>setRecurringForm({...recurringForm,profitabilityType:e.target.value as Expense["profitabilityType"]})} className={inputClass}><option value="DIRECT">Gasto directo</option><option value="LOGISTICS">Logística</option><option value="EXCLUDED">Excluir de rentabilidad</option></select></Field><Field label="Categoría"><select value={recurringForm.categoryId} onChange={(e)=>setRecurringForm({...recurringForm,categoryId:e.target.value,subcategoryId:""})} className={inputClass}><option value="">Seleccionar</option>{categories.filter(c=>c.isActive).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></Field><Field label="Subcategoría"><select value={recurringForm.subcategoryId} onChange={(e)=>setRecurringForm({...recurringForm,subcategoryId:e.target.value})} className={inputClass}><option value="">Sin subcategoría</option>{recurringSubs.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="Proveedor"><select value={recurringForm.supplierId} onChange={(e)=>setRecurringForm({...recurringForm,supplierId:e.target.value})} className={inputClass}><option value="">Sin proveedor</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.tradeName || s.legalName}</option>)}</select></Field><Field label="Operación"><select value={recurringForm.operationId} onChange={(e)=>setRecurringForm({...recurringForm,operationId:e.target.value})} className={inputClass}><option value="">Sin operación</option>{operations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></Field><Field label="Frecuencia"><select value={recurringForm.frequency} onChange={(e)=>setRecurringForm({...recurringForm,frequency:e.target.value as Recurring["frequency"]})} className={inputClass}><option value="WEEKLY">Semanal</option><option value="MONTHLY">Mensual</option><option value="QUARTERLY">Trimestral</option><option value="YEARLY">Anual</option></select></Field><Field label="Cada"><input type="number" min="1" value={recurringForm.interval} onChange={(e)=>setRecurringForm({...recurringForm,interval:e.target.value})} className={inputClass}/></Field><Field label="Inicio"><input type="date" value={recurringForm.startDate} onChange={(e)=>setRecurringForm({...recurringForm,startDate:e.target.value})} className={inputClass}/></Field><Field label="Fin opcional"><input type="date" value={recurringForm.endDate} onChange={(e)=>setRecurringForm({...recurringForm,endDate:e.target.value})} className={inputClass}/></Field><Field label="Días hasta vencimiento"><input type="number" min="0" value={recurringForm.dueDays} onChange={(e)=>setRecurringForm({...recurringForm,dueDays:e.target.value})} className={inputClass}/></Field><Field label="Tipo de comprobante"><input value={recurringForm.documentType} onChange={(e)=>setRecurringForm({...recurringForm,documentType:e.target.value})} className={inputClass}/></Field><Field label="Descripción" wide><input value={recurringForm.description} onChange={(e)=>setRecurringForm({...recurringForm,description:e.target.value})} className={inputClass}/></Field><Field label="Notas" wide><textarea value={recurringForm.notes} onChange={(e)=>setRecurringForm({...recurringForm,notes:e.target.value})} className={`${inputClass} min-h-20`}/></Field></div>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setRecurringOpen(false)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={saveRecurring} className={primaryButtonClass}>Guardar</button></div></Modal>}

    {paymentExpense && <Modal title={`Registrar pago · ${paymentExpense.description}`} onClose={()=>setPaymentExpense(null)}><div className="mb-4 rounded-xl bg-slate-50 p-3 text-sm"><span className="text-slate-500">Saldo pendiente:</span> <strong className="text-slate-950">{money(paymentExpense.balance, paymentExpense.currency)}</strong></div><div className="grid gap-4 md:grid-cols-2"><Field label="Importe"><input type="number" step="0.01" value={payment.amount} onChange={(e)=>setPayment({...payment,amount:e.target.value})} className={inputClass}/></Field><Field label="Fecha"><input type="date" value={payment.paymentDate} onChange={(e)=>setPayment({...payment,paymentDate:e.target.value})} className={inputClass}/></Field><Field label="Medio"><select value={payment.method} onChange={(e)=>setPayment({...payment,method:e.target.value})} className={inputClass}><option value="TRANSFER">Transferencia</option><option value="CASH">Efectivo</option><option value="CARD">Tarjeta</option><option value="CHECK">Cheque</option><option value="OTHER">Otro</option></select></Field><Field label="Referencia"><input value={payment.reference} onChange={(e)=>setPayment({...payment,reference:e.target.value})} className={inputClass}/></Field><Field label="Notas" wide><textarea value={payment.notes} onChange={(e)=>setPayment({...payment,notes:e.target.value})} className={`${inputClass} min-h-20`}/></Field></div>{message && <p className="mt-3 text-sm text-red-600">{message}</p>}<div className="mt-5 flex justify-end gap-2"><button onClick={()=>setPaymentExpense(null)} className={secondaryButtonClass}>Cancelar</button><button disabled={busy} onClick={savePayment} className={primaryButtonClass}>Registrar pago</button></div></Modal>}

    {cancelTarget && <Modal title="Anular gasto" onClose={()=>setCancelTarget(null)}><p className="mb-4 text-sm text-slate-600">La anulación conserva los pagos ya registrados y bloquea nuevos pagos.</p><Field label="Motivo"><textarea value={cancelReason} onChange={(e)=>setCancelReason(e.target.value)} className={`${inputClass} min-h-24`} placeholder="Indicá el motivo de la anulación"/></Field><div className="mt-5 flex justify-end gap-2"><button onClick={()=>setCancelTarget(null)} className={secondaryButtonClass}>Volver</button><button disabled={busy || !cancelReason.trim()} onClick={confirmCancelExpense} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">Anular gasto</button></div></Modal>}

    {categoryOpen && <Modal title="Categorías de gastos" onClose={()=>setCategoryOpen(false)}><div className="space-y-5"><div><label className="mb-1.5 block text-sm font-medium text-slate-700">Nueva categoría</label><div className="flex gap-2"><input value={categoryName} onChange={(e)=>setCategoryName(e.target.value)} className={inputClass}/><button onClick={createCategory} className={primaryButtonClass}>Agregar</button></div></div><div><label className="mb-1.5 block text-sm font-medium text-slate-700">Nueva subcategoría</label><div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]"><select value={subcategoryCategoryId} onChange={(e)=>setSubcategoryCategoryId(e.target.value)} className={inputClass}><option value="">Categoría</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><input value={subcategoryName} onChange={(e)=>setSubcategoryName(e.target.value)} className={inputClass} placeholder="Subcategoría"/><button onClick={createSubcategory} className={primaryButtonClass}>Agregar</button></div></div></div></Modal>}
  </div>;
}

function Tab({ active, onClick, icon, children }: { active:boolean; onClick:()=>void; icon:ReactNode; children:ReactNode }) { return <button onClick={onClick} className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${active ? "bg-white text-slate-950 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{icon}{children}</button>; }
function Metric({ label, values, icon }: { label:string; values:string[]; icon:ReactNode }) { return <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="flex items-center justify-between text-slate-500"><span className="text-sm">{label}</span>{icon}</div><div className="mt-2 space-y-1 text-xl font-semibold text-slate-950">{values.map((value) => <div key={value}>{value}</div>)}</div></div>; }
function Field({ label, wide, children }: { label:string; wide?:boolean; children:ReactNode }) { return <label className={wide ? "md:col-span-2" : ""}><span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>{children}</label>; }
function Modal({ title, onClose, children }: { title:string; onClose:()=>void; children:ReactNode }) { return <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(e)=>{if(e.target===e.currentTarget)onClose();}}><div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-xl"><div className="sticky top-0 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4"><h2 className="text-lg font-semibold text-slate-950">{title}</h2><button onClick={onClose} className="rounded-lg p-2 hover:bg-slate-100"><X className="h-4 w-4"/></button></div><div className="p-5">{children}</div></div></div>; }
