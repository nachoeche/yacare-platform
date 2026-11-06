"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CircleDollarSign,
  Clock3,
  Pencil,
  Plus,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";

type Status = "DRAFT" | "CONFIRMED" | "CANCELLED" | "COMPLETED";

type Product = {
  id: string;
  name: string;
  sku: string | null;
  unit: string | null;
};

type Operation = {
  id: string;
  name: string;
  status: string;
  startsAt: string | null;
  endsAt: string | null;
};

type SupplierOption = { id: string; legalName: string; tradeName: string | null; classification: string };

type Subrental = {
  id: string;
  supplierId: string | null;
  providerName: string;
  quantity: number;
  startsAt: string;
  endsAt: string;
  totalCost: number;
  status: Status;
  notes: string | null;
  catalogItemId: string;
  operationId: string | null;
  catalogItem: Product;
  operation: Operation | null;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  companyName: string;
  initialSubrentals: Subrental[];
  products: Product[];
  operations: Operation[];
  suppliers: SupplierOption[];
  canManage: boolean;
};

type FormState = {
  catalogItemId: string;
  operationId: string;
  supplierId: string;
  providerName: string;
  quantity: string;
  startsAt: string;
  endsAt: string;
  totalCost: string;
  notes: string;
};

const emptyForm: FormState = {
  catalogItemId: "",
  operationId: "",
  supplierId: "",
  providerName: "",
  quantity: "",
  startsAt: "",
  endsAt: "",
  totalCost: "0",
  notes: "",
};

const statusLabel: Record<Status, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmado",
  CANCELLED: "Cancelado",
  COMPLETED: "Completado",
};

const statusClass: Record<Status, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  CONFIRMED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-700",
  COMPLETED: "bg-blue-50 text-blue-700",
};

function toLocalInput(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function SubrentalsPageClient({
  companyName,
  initialSubrentals,
  products,
  operations,
  suppliers,
  canManage,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialSubrentals);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"ALL" | Status>("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Subrental | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesStatus = status === "ALL" || item.status === status;
      const matchesSearch =
        !normalized ||
        item.providerName.toLowerCase().includes(normalized) ||
        item.catalogItem.name.toLowerCase().includes(normalized) ||
        item.catalogItem.sku?.toLowerCase().includes(normalized) ||
        item.operation?.name.toLowerCase().includes(normalized);
      return matchesStatus && matchesSearch;
    });
  }, [items, search, status]);

  const confirmedCapacity = items
    .filter((item) => item.status === "CONFIRMED")
    .reduce((sum, item) => sum + item.quantity, 0);

  const committedCost = items
    .filter((item) => item.status === "CONFIRMED" || item.status === "COMPLETED")
    .reduce((sum, item) => sum + item.totalCost, 0);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
    setMessage(null);
  }

  function openEdit(item: Subrental) {
    setEditing(item);
    setForm({
      catalogItemId: item.catalogItemId,
      operationId: item.operationId ?? "",
      supplierId: item.supplierId ?? "",
      providerName: item.providerName,
      quantity: String(item.quantity),
      startsAt: toLocalInput(item.startsAt),
      endsAt: toLocalInput(item.endsAt),
      totalCost: String(item.totalCost),
      notes: item.notes ?? "",
    });
    setModalOpen(true);
    setMessage(null);
  }

  async function save() {
    setSaving(true);
    setMessage(null);

    try {
      const response = await fetch(
        editing ? `/api/subrentals/${editing.id}` : "/api/subrentals",
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            quantity: Number(form.quantity),
            totalCost: Number(form.totalCost || 0),
            startsAt: new Date(form.startsAt).toISOString(),
            endsAt: new Date(form.endsAt).toISOString(),
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el subalquiler.");

      const item = data.subrental as Subrental;
      setItems((current) =>
        editing
          ? current.map((candidate) => (candidate.id === item.id ? item : candidate))
          : [item, ...current]
      );
      setModalOpen(false);
      setMessage({ type: "success", text: editing ? "Subalquiler actualizado." : "Subalquiler creado como borrador." });
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "No se pudo guardar." });
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(item: Subrental, nextStatus: "CONFIRMED" | "CANCELLED" | "COMPLETED") {
    setPendingId(item.id);
    setMessage(null);
    try {
      const response = await fetch(`/api/subrentals/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo cambiar el estado.");
      const updated = data.subrental as Subrental;
      setItems((current) => current.map((candidate) => (candidate.id === updated.id ? updated : candidate)));
      setMessage({ type: "success", text: `Subalquiler ${statusLabel[nextStatus].toLowerCase()}.` });
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "No se pudo cambiar el estado." });
    } finally {
      setPendingId(null);
    }
  }

  async function remove(item: Subrental) {
    if (!window.confirm(`¿Eliminar el subalquiler en borrador de ${item.catalogItem.name}?`)) return;
    setPendingId(item.id);
    try {
      const response = await fetch(`/api/subrentals/${item.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo eliminar.");
      setItems((current) => current.filter((candidate) => candidate.id !== item.id));
      setMessage({ type: "success", text: "Subalquiler eliminado." });
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "No se pudo eliminar." });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <div className="space-y-6 p-6 lg:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{companyName}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">Subalquileres</h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-600">
            Capacidad externa temporal para cubrir faltantes de inventario retornable sin alterar el stock propio.
          </p>
        </div>
        {canManage ? <button onClick={openCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800">
          <Plus className="h-4 w-4" /> Nuevo subalquiler
        </button> : null}
      </div>

      {message && (
        <div className={`rounded-xl border px-4 py-3 text-sm ${message.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
          {message.text}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Summary icon={<Truck className="h-5 w-5" />} label="Subalquileres" value={items.length} />
        <Summary icon={<Clock3 className="h-5 w-5" />} label="Capacidad confirmada" value={formatQuantity(confirmedCapacity)} />
        <Summary icon={<CircleDollarSign className="h-5 w-5" />} label="Costo comprometido" value={formatMoney(committedCost)} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar proveedor, producto u operación" className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-400" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value as "ALL" | Status)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400">
            <option value="ALL">Todos los estados</option>
            <option value="DRAFT">Borrador</option>
            <option value="CONFIRMED">Confirmado</option>
            <option value="COMPLETED">Completado</option>
            <option value="CANCELLED">Cancelado</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Cantidad</th>
                <th className="px-4 py-3">Período</th>
                <th className="px-4 py-3">Operación</th>
                <th className="px-4 py-3">Costo</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{item.catalogItem.name}</div>
                    <div className="text-xs text-slate-500">{item.catalogItem.sku || "Sin SKU"}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{item.providerName}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{formatQuantity(item.quantity)} {item.catalogItem.unit ?? ""}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{formatDate(item.startsAt)}</div>
                    <div className="text-xs text-slate-400">hasta {formatDate(item.endsAt)}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.operation?.name ?? "Capacidad compartida"}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{formatMoney(item.totalCost)}</td>
                  <td className="px-4 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[item.status]}`}>{statusLabel[item.status]}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      {item.status === "DRAFT" && (
                        <>
                          {canManage ? <IconButton title="Editar" onClick={() => openEdit(item)} disabled={pendingId === item.id}><Pencil className="h-4 w-4" /></IconButton> : null}
                          {canManage ? <IconButton title="Confirmar" onClick={() => changeStatus(item, "CONFIRMED")} disabled={pendingId === item.id}><Check className="h-4 w-4" /></IconButton> : null}
                          {canManage ? <IconButton title="Eliminar" onClick={() => remove(item)} disabled={pendingId === item.id}><Trash2 className="h-4 w-4" /></IconButton> : null}
                        </>
                      )}
                      {item.status === "CONFIRMED" && (
                        <>
                          {canManage ? <IconButton title="Completar" onClick={() => changeStatus(item, "COMPLETED")} disabled={pendingId === item.id}><Check className="h-4 w-4" /></IconButton> : null}
                          {canManage ? <IconButton title="Cancelar" onClick={() => changeStatus(item, "CANCELLED")} disabled={pendingId === item.id}><X className="h-4 w-4" /></IconButton> : null}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-slate-500">No hay subalquileres para los filtros actuales.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) setModalOpen(false); }}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-slate-950">{editing ? "Editar subalquiler" : "Nuevo subalquiler"}</h2>
                <p className="mt-1 text-sm text-slate-500">Se crea como borrador. La capacidad solo impacta disponibilidad al confirmarlo.</p>
              </div>
              <button onClick={() => !saving && setModalOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Field label="Producto retornable">
                <select value={form.catalogItemId} onChange={(e) => setForm({ ...form, catalogItemId: e.target.value })} className="input" required>
                  <option value="">Seleccionar producto</option>
                  {products.map((product) => <option key={product.id} value={product.id}>{product.name}{product.sku ? ` · ${product.sku}` : ""}</option>)}
                </select>
              </Field>
              <Field label="Proveedor registrado">
                <select value={form.supplierId} onChange={(e) => { const supplierId=e.target.value; const supplier=suppliers.find((x)=>x.id===supplierId); setForm({ ...form, supplierId, providerName: supplier ? (supplier.tradeName || supplier.legalName) : form.providerName }); }} className="input">
                  <option value="">Proveedor manual / no registrado</option>
                  {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.tradeName || supplier.legalName}</option>)}
                </select>
              </Field>
              <Field label={form.supplierId ? "Proveedor (snapshot)" : "Proveedor manual"}>
                <input value={form.providerName} onChange={(e) => setForm({ ...form, providerName: e.target.value })} className="input" placeholder="Nombre o razón social" disabled={Boolean(form.supplierId)} />
              </Field>
              <Field label="Cantidad">
                <input type="number" min="0.001" step="0.001" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className="input" />
              </Field>
              <Field label="Costo total">
                <input type="number" min="0" step="0.01" value={form.totalCost} onChange={(e) => setForm({ ...form, totalCost: e.target.value })} className="input" />
              </Field>
              <Field label="Desde">
                <input type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} className="input" />
              </Field>
              <Field label="Hasta">
                <input type="datetime-local" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} className="input" />
              </Field>
              <div className="md:col-span-2">
                <Field label="Operación relacionada (opcional)">
                  <select value={form.operationId} onChange={(e) => setForm({ ...form, operationId: e.target.value })} className="input">
                    <option value="">Capacidad compartida durante el período</option>
                    {operations.map((operation) => <option key={operation.id} value={operation.id}>{operation.name} · {operation.status}</option>)}
                  </select>
                </Field>
                <p className="mt-1 text-xs text-slate-500">Si vinculás una Operación, la capacidad adicional solo se tendrá en cuenta para esa Operación.</p>
              </div>
              <div className="md:col-span-2">
                <Field label="Notas">
                  <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input resize-none" placeholder="Condiciones, referencia, contacto, etc." />
                </Field>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button onClick={() => setModalOpen(false)} disabled={saving} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancelar</button>
              <button onClick={save} disabled={saving || !form.catalogItemId || !form.providerName.trim() || !form.quantity || !form.startsAt || !form.endsAt} className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Guardando..." : "Guardar borrador"}</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        :global(.input) {
          width: 100%;
          border: 1px solid rgb(226 232 240);
          border-radius: 0.75rem;
          padding: 0.625rem 0.75rem;
          font-size: 0.875rem;
          color: rgb(15 23 42);
          outline: none;
          background: white;
        }
        :global(.input:focus) { border-color: rgb(148 163 184); }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>{children}</label>;
}

function Summary({ icon, label, value }: { icon: ReactNode; label: string; value: string | number }) {
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><div className="rounded-xl bg-slate-100 p-2.5 text-slate-700">{icon}</div><div><div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div><div className="mt-1 text-xl font-semibold text-slate-950">{value}</div></div></div></div>;
}

function IconButton({ title, onClick, disabled, children }: { title: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return <button type="button" title={title} onClick={onClick} disabled={disabled} className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-950 disabled:opacity-40">{children}</button>;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 2 }).format(value);
}

function formatQuantity(value: number) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 }).format(value);
}
