"use client";

import { useMemo, useState, type ReactNode } from "react";
import {
  CheckCircle2,
  ClipboardList,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  X,
  XCircle,
} from "lucide-react";

type SupplierOption = { id: string; legalName: string; tradeName?: string | null; taxId?: string | null };
type ProductOption = {
  id: string;
  name: string;
  sku?: string | null;
  unit?: string | null;
  cost?: string | number | null;
  operationalType?: string | null;
  trackStock: boolean;
};
type OrderItem = {
  id: string;
  catalogItemId: string;
  descriptionSnapshot: string;
  skuSnapshot?: string | null;
  unitSnapshot?: string | null;
  quantity: string | number;
  unitCost: string | number;
  receivedQuantity: number;
};
type ReceiptItem = {
  id: string;
  purchaseOrderItemId: string;
  descriptionSnapshot: string;
  quantity: string | number;
};
type Receipt = {
  id: string;
  number: string;
  status: "DRAFT" | "CONFIRMED";
  receivedAt?: string | null;
  confirmedAt?: string | null;
  notes?: string | null;
  items: ReceiptItem[];
};
type Order = {
  id: string;
  number: string;
  status: "DRAFT" | "SENT" | "PARTIALLY_RECEIVED" | "RECEIVED" | "CANCELLED";
  supplierId: string;
  supplierNameSnapshot: string;
  supplierTaxIdSnapshot?: string | null;
  orderDate: string;
  expectedAt?: string | null;
  currency: string;
  notes?: string | null;
  items: OrderItem[];
  receipts: Receipt[];
};

type DraftItem = { catalogItemId: string; quantity: string; unitCost: string };
type OrderForm = {
  supplierId: string;
  orderDate: string;
  expectedAt: string;
  currency: string;
  notes: string;
  items: DraftItem[];
};

const statusLabel: Record<Order["status"], string> = {
  DRAFT: "Borrador",
  SENT: "Enviada",
  PARTIALLY_RECEIVED: "Recepción parcial",
  RECEIVED: "Recibida",
  CANCELLED: "Cancelada",
};

const statusClass: Record<Order["status"], string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-blue-50 text-blue-700",
  PARTIALLY_RECEIVED: "bg-amber-50 text-amber-700",
  RECEIVED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-700",
};

function today() {
  return new Date().toISOString().slice(0, 10);
}

function emptyForm(): OrderForm {
  return { supplierId: "", orderDate: today(), expectedAt: "", currency: "ARS", notes: "", items: [] };
}

function money(value: number, currency = "ARS") {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency, maximumFractionDigits: 2 }).format(value);
}

function orderTotal(order: Order) {
  return order.items.reduce((sum, item) => sum + Number(item.quantity) * Number(item.unitCost), 0);
}

export function PurchasingClient({
  initialOrders,
  suppliers,
  products,
}: {
  initialOrders: Order[];
  suppliers: SupplierOption[];
  products: ProductOption[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [query, setQuery] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [editing, setEditing] = useState<Order | null>(null);
  const [form, setForm] = useState<OrderForm>(emptyForm());
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [receiptItems, setReceiptItems] = useState<Record<string, string>>({});
  const [receiptNotes, setReceiptNotes] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) =>
      `${order.number} ${order.supplierNameSnapshot} ${order.supplierTaxIdSnapshot ?? ""}`.toLowerCase().includes(q)
    );
  }, [orders, query]);

  async function refresh() {
    const response = await fetch("/api/purchasing/orders");
    const data = await response.json();
    if (response.ok) setOrders(data.orders);
  }

  function startOrder(order?: Order) {
    setMessage("");
    setEditing(order ?? null);
    setForm(
      order
        ? {
            supplierId: order.supplierId,
            orderDate: order.orderDate.slice(0, 10),
            expectedAt: order.expectedAt?.slice(0, 10) ?? "",
            currency: order.currency,
            notes: order.notes ?? "",
            items: order.items.map((item) => ({
              catalogItemId: item.catalogItemId,
              quantity: String(item.quantity),
              unitCost: String(item.unitCost),
            })),
          }
        : emptyForm()
    );
    setOrderOpen(true);
  }

  function addLine() {
    setForm((current) => ({ ...current, items: [...current.items, { catalogItemId: "", quantity: "1", unitCost: "0" }] }));
  }

  function selectProduct(index: number, catalogItemId: string) {
    const product = products.find((item) => item.id === catalogItemId);
    setForm((current) => ({
      ...current,
      items: current.items.map((item, i) =>
        i === index ? { ...item, catalogItemId, unitCost: product?.cost != null ? String(product.cost) : item.unitCost } : item
      ),
    }));
  }

  async function saveOrder() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(editing ? `/api/purchasing/orders/${editing.id}` : "/api/purchasing/orders", {
        method: editing ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo guardar la orden.");
      await refresh();
      setOrderOpen(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo guardar la orden.");
    } finally {
      setBusy(false);
    }
  }

  async function action(path: string, errorMessage: string) {
    setBusy(true);
    try {
      const response = await fetch(path, { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || errorMessage);
      await refresh();
    } catch (error) {
      alert(error instanceof Error ? error.message : errorMessage);
    } finally {
      setBusy(false);
    }
  }

  async function removeOrder(order: Order) {
    if (!confirm(`¿Eliminar ${order.number}?`)) return;
    const response = await fetch(`/api/purchasing/orders/${order.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "No se pudo eliminar la orden.");
    await refresh();
  }

  function startReceipt(order: Order) {
    const values: Record<string, string> = {};
    for (const item of order.items) {
      const remaining = Math.max(0, Number(item.quantity) - Number(item.receivedQuantity ?? 0));
      values[item.id] = remaining > 0 ? String(remaining) : "0";
    }
    setReceiptItems(values);
    setReceiptNotes("");
    setReceiptOrder(order);
    setMessage("");
  }

  async function saveReceipt() {
    if (!receiptOrder) return;
    setBusy(true);
    setMessage("");
    try {
      const items = receiptOrder.items
        .map((item) => ({ purchaseOrderItemId: item.id, quantity: Number(receiptItems[item.id] || 0) }))
        .filter((item) => item.quantity > 0);
      const response = await fetch(`/api/purchasing/orders/${receiptOrder.id}/receipts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items, notes: receiptNotes, receivedAt: new Date().toISOString() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo crear la recepción.");
      await refresh();
      setReceiptOrder(null);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "No se pudo crear la recepción.");
    } finally {
      setBusy(false);
    }
  }

  async function confirmReceipt(receipt: Receipt) {
    if (!confirm(`Confirmar ${receipt.number}? Esta acción impactará Stock y no puede deshacerse eliminando la recepción.`)) return;
    await action(`/api/purchasing/receipts/${receipt.id}/confirm`, "No se pudo confirmar la recepción.");
  }

  async function deleteReceipt(receipt: Receipt) {
    if (!confirm(`¿Eliminar el borrador ${receipt.number}?`)) return;
    const response = await fetch(`/api/purchasing/receipts/${receipt.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) return alert(data.error || "No se pudo eliminar la recepción.");
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">Proveedores y compras</p>
          <h1 className="text-3xl font-bold text-slate-950">Compras</h1>
          <p className="mt-1 text-slate-600">Órdenes de compra y recepciones físicas integradas con Stock.</p>
        </div>
        <button onClick={() => startOrder()} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 font-semibold text-white">
          <Plus className="h-4 w-4" /> Nueva orden
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <Metric label="Órdenes" value={orders.length} />
        <Metric label="Pendientes" value={orders.filter((o) => ["SENT", "PARTIALLY_RECEIVED"].includes(o.status)).length} />
        <Metric label="Recibidas" value={orders.filter((o) => o.status === "RECEIVED").length} />
        <Metric label="Borradores" value={orders.filter((o) => o.status === "DRAFT").length} />
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por orden, proveedor o CUIT..." className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4" />
      </div>

      <div className="space-y-4">
        {filtered.map((order) => (
          <div key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-950">{order.number}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[order.status]}`}>{statusLabel[order.status]}</span>
                </div>
                <div className="mt-1 text-sm text-slate-600">{order.supplierNameSnapshot}{order.supplierTaxIdSnapshot ? ` · CUIT ${order.supplierTaxIdSnapshot}` : ""}</div>
                <div className="mt-1 text-xs text-slate-500">Orden {new Date(order.orderDate).toLocaleDateString("es-AR")} · Total {money(orderTotal(order), order.currency)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {order.status === "DRAFT" && <button onClick={() => startOrder(order)} className="action"><Pencil className="h-4 w-4" />Editar</button>}
                {order.status === "DRAFT" && <button disabled={busy} onClick={() => action(`/api/purchasing/orders/${order.id}/send`, "No se pudo enviar la orden.")} className="action"><Send className="h-4 w-4" />Enviar</button>}
                {["SENT", "PARTIALLY_RECEIVED"].includes(order.status) && <button onClick={() => startReceipt(order)} className="action-primary"><PackageCheck className="h-4 w-4" />Recibir</button>}
                {["DRAFT", "SENT"].includes(order.status) && <button disabled={busy} onClick={() => action(`/api/purchasing/orders/${order.id}/cancel`, "No se pudo cancelar la orden.")} className="action"><XCircle className="h-4 w-4" />Cancelar</button>}
                {order.status === "DRAFT" && <button onClick={() => removeOrder(order)} className="action-danger"><Trash2 className="h-4 w-4" /></button>}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3 pl-5">Producto</th><th>Pedido</th><th>Recibido</th><th>Pendiente</th><th>Costo unit.</th><th className="pr-5 text-right">Subtotal</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {order.items.map((item) => {
                    const pending = Math.max(0, Number(item.quantity) - Number(item.receivedQuantity ?? 0));
                    return <tr key={item.id}><td className="p-3 pl-5"><div className="font-medium text-slate-900">{item.descriptionSnapshot}</div><div className="text-xs text-slate-500">{item.skuSnapshot ?? "Sin SKU"}</div></td><td>{Number(item.quantity).toLocaleString("es-AR")}</td><td>{Number(item.receivedQuantity ?? 0).toLocaleString("es-AR")}</td><td className={pending > 0 ? "font-semibold text-amber-700" : "font-semibold text-emerald-700"}>{pending.toLocaleString("es-AR")}</td><td>{money(Number(item.unitCost), order.currency)}</td><td className="pr-5 text-right font-medium">{money(Number(item.quantity) * Number(item.unitCost), order.currency)}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>

            {order.receipts.length > 0 && <div className="border-t border-slate-100 bg-slate-50/60 p-4"><div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Recepciones</div><div className="grid gap-2 lg:grid-cols-2">{order.receipts.map((receipt) => <div key={receipt.id} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3"><div><div className="flex items-center gap-2"><span className="font-semibold text-slate-900">{receipt.number}</span><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${receipt.status === "CONFIRMED" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{receipt.status === "CONFIRMED" ? "Confirmada" : "Borrador"}</span></div><div className="mt-1 text-xs text-slate-500">{receipt.items.length} líneas · {receipt.receivedAt ? new Date(receipt.receivedAt).toLocaleString("es-AR") : "Sin fecha"}</div></div>{receipt.status === "DRAFT" && <div className="flex gap-1"><button onClick={() => confirmReceipt(receipt)} className="rounded-lg p-2 text-emerald-700" title="Confirmar e impactar stock"><CheckCircle2 className="h-5 w-5" /></button><button onClick={() => deleteReceipt(receipt)} className="rounded-lg p-2 text-red-600" title="Eliminar borrador"><Trash2 className="h-4 w-4" /></button></div>}</div>)}</div></div>}
          </div>
        ))}
        {!filtered.length && <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">No hay órdenes de compra para mostrar.</div>}
      </div>

      {orderOpen && <Modal title={editing ? `Editar ${editing.number}` : "Nueva orden de compra"} icon={<ClipboardList className="h-5 w-5 text-emerald-700" />} close={() => setOrderOpen(false)}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="field">Proveedor *<select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} className="input"><option value="">Seleccionar...</option>{suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.legalName}{supplier.tradeName ? ` · ${supplier.tradeName}` : ""}</option>)}</select></label>
          <label className="field">Moneda<input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} className="input" /></label>
          <label className="field">Fecha de orden<input type="date" value={form.orderDate} onChange={(e) => setForm({ ...form, orderDate: e.target.value })} className="input" /></label>
          <label className="field">Entrega esperada<input type="date" value={form.expectedAt} onChange={(e) => setForm({ ...form, expectedAt: e.target.value })} className="input" /></label>
        </div>
        <div className="mt-5 rounded-xl border border-slate-200">
          <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h3 className="font-semibold text-slate-900">Productos</h3><p className="text-xs text-slate-500">La recepción física se hará luego contra estas líneas.</p></div><button onClick={addLine} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium">Agregar línea</button></div>
          <div className="space-y-3 p-4">{form.items.map((item, index) => <div key={index} className="grid gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-[1fr_120px_160px_40px]"><select value={item.catalogItemId} onChange={(e) => selectProduct(index, e.target.value)} className="input"><option value="">Producto...</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name}{product.sku ? ` · ${product.sku}` : ""}</option>)}</select><input type="number" min="0.001" step="0.001" value={item.quantity} onChange={(e) => setForm({ ...form, items: form.items.map((line, i) => i === index ? { ...line, quantity: e.target.value } : line) })} className="input" placeholder="Cantidad"/><input type="number" min="0" step="0.01" value={item.unitCost} onChange={(e) => setForm({ ...form, items: form.items.map((line, i) => i === index ? { ...line, unitCost: e.target.value } : line) })} className="input" placeholder="Costo unitario"/><button onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== index) })} className="rounded-lg p-2 text-red-600"><Trash2 className="h-4 w-4" /></button></div>)}</div>
        </div>
        <label className="field mt-4">Notas<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input min-h-24" /></label>
        {message && <p className="mt-3 text-sm text-red-600">{message}</p>}
        <div className="mt-5 flex justify-end gap-2"><button onClick={() => setOrderOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2">Cancelar</button><button disabled={busy} onClick={saveOrder} className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white">Guardar borrador</button></div>
      </Modal>}

      {receiptOrder && <Modal title={`Recepción · ${receiptOrder.number}`} icon={<PackageCheck className="h-5 w-5 text-emerald-700" />} close={() => setReceiptOrder(null)}>
        <p className="mb-4 text-sm text-slate-600">Proveedor: <strong>{receiptOrder.supplierNameSnapshot}</strong>. Ingresá sólo lo efectivamente recibido.</p>
        <div className="overflow-hidden rounded-xl border border-slate-200"><table className="w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="p-3">Producto</th><th>Pedido</th><th>Ya recibido</th><th className="pr-3">Recibir ahora</th></tr></thead><tbody className="divide-y">{receiptOrder.items.map((item) => { const remaining = Math.max(0, Number(item.quantity) - Number(item.receivedQuantity ?? 0)); return <tr key={item.id}><td className="p-3 font-medium text-slate-900">{item.descriptionSnapshot}</td><td>{Number(item.quantity)}</td><td>{Number(item.receivedQuantity ?? 0)}</td><td className="pr-3"><input disabled={remaining <= 0} type="number" min="0" max={remaining} step="0.001" value={receiptItems[item.id] ?? "0"} onChange={(e) => setReceiptItems({ ...receiptItems, [item.id]: e.target.value })} className="input w-32" /></td></tr>; })}</tbody></table></div>
        <label className="field mt-4">Notas de recepción<textarea value={receiptNotes} onChange={(e) => setReceiptNotes(e.target.value)} className="input min-h-20" /></label>
        <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">La recepción se crea primero como <strong>borrador</strong>. El stock recién cambia cuando confirmás el comprobante desde la orden.</div>
        {message && <p className="mt-3 text-sm text-red-600">{message}</p>}
        <div className="mt-5 flex justify-end gap-2"><button onClick={() => setReceiptOrder(null)} className="rounded-xl border border-slate-200 px-4 py-2">Cancelar</button><button disabled={busy} onClick={saveReceipt} className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white">Crear recepción</button></div>
      </Modal>}

      <style jsx>{`
        .action { display:flex;align-items:center;gap:.4rem;border:1px solid #e2e8f0;border-radius:.75rem;padding:.5rem .75rem;font-size:.875rem;font-weight:600;color:#475569;background:white; }
        .action-primary { display:flex;align-items:center;gap:.4rem;border-radius:.75rem;padding:.5rem .75rem;font-size:.875rem;font-weight:600;color:white;background:#047857; }
        .action-danger { display:flex;align-items:center;border-radius:.75rem;padding:.5rem;color:#dc2626; }
        .field { display:block;font-size:.875rem;font-weight:500;color:#334155; }
        .input { margin-top:.25rem;width:100%;border:1px solid #e2e8f0;border-radius:.75rem;padding:.625rem .75rem;background:white;color:#0f172a; }
      `}</style>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4"><div className="text-2xl font-bold text-slate-950">{value}</div><div className="text-sm text-slate-500">{label}</div></div>;
}

function Modal({ title, icon, close, children }: { title: string; icon: ReactNode; close: () => void; children: ReactNode }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><div className="flex items-center gap-2">{icon}<h2 className="text-xl font-bold text-slate-950">{title}</h2></div><button onClick={close} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></div>{children}</div></div>;
}
