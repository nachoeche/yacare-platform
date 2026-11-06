"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCcw, RotateCcw, Wrench, Trash2 } from "lucide-react";

type Source = "OWNED" | "EXTERNAL";
type Product = {
  catalogItemId: string;
  name: string;
  unit: string | null;
  ownedDelivered: number;
  externalDelivered: number;
  ownedResolved: number;
  externalResolved: number;
  ownedPending: number;
  externalPending: number;
  pending: number;
};
type Operation = {
  id: string;
  name: string;
  status: string;
  startsAt: string | null;
  client: { name: string } | null;
  products: Product[];
  pending: number;
};
type InventoryRow = { catalogItemId: string; name: string; unit: string | null; state: "DAMAGED" | "IN_REPAIR" | "LOST"; quantity: number };
type RecordRow = {
  id: string;
  returnedAt: string;
  responsibleName: string;
  operation: { id: string; name: string };
  items: Array<{ id: string; nameSnapshot: string; source: Source; returnedOkQuantity: number; damagedQuantity: number; lostQuantity: number }>;
};
type DraftLine = { catalogItemId: string; source: Source; returnedOkQuantity: string; damagedQuantity: string; lostQuantity: string };

async function readJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Ocurrió un error inesperado.");
  return data;
}

export function ReturnsClient({ canRegister, canManage }: { canRegister: boolean; canManage: boolean }) {
  const [operations, setOperations] = useState<Operation[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [inventory, setInventory] = useState<InventoryRow[]>([]);
  const [selectedOperationId, setSelectedOperationId] = useState("");
  const [responsibleName, setResponsibleName] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await readJson(await fetch("/api/returns", { cache: "no-store" }));
      setOperations(data.operations);
      setRecords(data.records);
      setInventory(data.inventory);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las devoluciones.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const selectedOperation = useMemo(
    () => operations.find((operation) => operation.id === selectedOperationId) ?? null,
    [operations, selectedOperationId]
  );

  useEffect(() => {
    if (!selectedOperation) {
      setLines([]);
      return;
    }
    const next: DraftLine[] = [];
    for (const product of selectedOperation.products) {
      if (product.ownedPending > 0) next.push({ catalogItemId: product.catalogItemId, source: "OWNED", returnedOkQuantity: "0", damagedQuantity: "0", lostQuantity: "0" });
      if (product.externalPending > 0) next.push({ catalogItemId: product.catalogItemId, source: "EXTERNAL", returnedOkQuantity: "0", damagedQuantity: "0", lostQuantity: "0" });
    }
    setLines(next);
  }, [selectedOperation]);

  function updateLine(index: number, field: "returnedOkQuantity" | "damagedQuantity" | "lostQuantity", value: string) {
    setLines((current) => current.map((line, lineIndex) => lineIndex === index ? { ...line, [field]: value } : line));
  }

  async function saveReturn() {
    if (!selectedOperationId || !responsibleName.trim()) return;
    const payloadItems = lines.map((line) => ({
      catalogItemId: line.catalogItemId,
      source: line.source,
      returnedOkQuantity: Number(line.returnedOkQuantity || 0),
      damagedQuantity: Number(line.damagedQuantity || 0),
      lostQuantity: Number(line.lostQuantity || 0),
    })).filter((line) => line.returnedOkQuantity + line.damagedQuantity + line.lostQuantity > 0);
    if (!payloadItems.length) {
      setError("Ingresá al menos una cantidad devuelta, dañada o perdida.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await readJson(await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationId: selectedOperationId, responsibleName, notes: notes || null, items: payloadItems }),
      }));
      setResponsibleName("");
      setNotes("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo registrar la devolución.");
    } finally {
      setSaving(false);
    }
  }

  async function inventoryAction(row: InventoryRow, action: "REPAIR_START" | "REPAIR_COMPLETE" | "WRITE_OFF_LOST") {
    const raw = window.prompt(`Cantidad para ${action} (máx. ${row.quantity})`, String(row.quantity));
    if (raw === null) return;
    const quantity = Number(raw.replace(",", "."));
    if (!Number.isFinite(quantity) || quantity <= 0 || quantity > row.quantity) {
      setError("Cantidad inválida.");
      return;
    }
    try {
      await readJson(await fetch("/api/returns/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catalogItemId: row.catalogItemId, action, quantity }),
      }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el inventario.");
    }
  }

  return <div className="space-y-6">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <p className="text-sm font-medium text-emerald-700">Logística</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Devoluciones, daños y pérdidas</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-500">Registrá devoluciones parciales o completas. Solo las unidades devueltas OK vuelven a disponibilidad; lo pendiente, dañado o perdido sigue fuera de servicio.</p>
      </div>
      <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><RefreshCcw className="h-4 w-4" />Actualizar</button>
    </div>

    {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="grid gap-4 lg:grid-cols-3">
        <label className="space-y-2 text-sm lg:col-span-2"><span className="font-medium text-slate-700">Operación con material entregado</span><select value={selectedOperationId} onChange={(e) => setSelectedOperationId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2"><option value="">Seleccionar...</option>{operations.filter((operation) => operation.pending > 0).map((operation) => <option key={operation.id} value={operation.id}>{operation.name}{operation.client ? ` · ${operation.client.name}` : ""} · Pendiente {operation.pending}</option>)}</select></label>
        <label className="space-y-2 text-sm"><span className="font-medium text-slate-700">Responsable</span><input value={responsibleName} onChange={(e) => setResponsibleName(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" placeholder="Nombre" /></label>
      </div>

      {selectedOperation ? <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Producto</th><th className="px-3 py-2">Origen</th><th className="px-3 py-2">Pendiente</th><th className="px-3 py-2">Devuelto OK</th><th className="px-3 py-2">Dañado</th><th className="px-3 py-2">Perdido</th></tr></thead><tbody className="divide-y divide-slate-100">{lines.map((line, index) => {
        const product = selectedOperation.products.find((item) => item.catalogItemId === line.catalogItemId)!;
        const pending = line.source === "OWNED" ? product.ownedPending : product.externalPending;
        return <tr key={`${line.catalogItemId}:${line.source}`}><td className="px-3 py-3 font-medium text-slate-900">{product.name}<div className="text-xs font-normal text-slate-500">{product.unit ?? "unidad"}</div></td><td className="px-3 py-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${line.source === "OWNED" ? "bg-emerald-100 text-emerald-700" : "bg-sky-100 text-sky-700"}`}>{line.source === "OWNED" ? "Propio" : "Subalquilado"}</span></td><td className="px-3 py-3 font-semibold">{pending}</td>{(["returnedOkQuantity", "damagedQuantity", "lostQuantity"] as const).map((field) => <td key={field} className="px-3 py-3"><input type="number" min="0" step="0.001" value={line[field]} onChange={(e) => updateLine(index, field, e.target.value)} className="w-28 rounded-lg border border-slate-200 px-2 py-1.5" /></td>)}</tr>;
      })}</tbody></table></div> : null}

      <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end"><label className="flex-1 space-y-2 text-sm"><span className="font-medium text-slate-700">Notas (opcional)</span><input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2" /></label>{canRegister ? <button disabled={!selectedOperation || !responsibleName.trim() || saving} onClick={() => void saveReturn()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><RotateCcw className="h-4 w-4" />{saving ? "Registrando..." : "Registrar devolución"}</button> : null}</div>
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-semibold text-slate-950">Inventario fuera de servicio</h2><p className="mt-1 text-sm text-slate-500">Daños, reparaciones y pérdidas siguen sin disponibilidad hasta completar su resolución.</p><div className="mt-4 overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-3 py-2">Producto</th><th className="px-3 py-2">Estado</th><th className="px-3 py-2">Cantidad</th><th className="px-3 py-2 text-right">Acción</th></tr></thead><tbody className="divide-y divide-slate-100">{inventory.map((row) => <tr key={`${row.catalogItemId}:${row.state}`}><td className="px-3 py-3 font-medium">{row.name}</td><td className="px-3 py-3">{row.state}</td><td className="px-3 py-3">{row.quantity}</td><td className="px-3 py-3"><div className="flex justify-end gap-2">{canManage && row.state === "DAMAGED" ? <button onClick={() => void inventoryAction(row, "REPAIR_START")} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"><Wrench className="h-3.5 w-3.5" />Iniciar reparación</button> : null}{canManage && row.state === "IN_REPAIR" ? <button onClick={() => void inventoryAction(row, "REPAIR_COMPLETE")} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white">Finalizar reparación</button> : null}{canManage && row.state === "LOST" ? <button onClick={() => void inventoryAction(row, "WRITE_OFF_LOST")} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs text-rose-700"><Trash2 className="h-3.5 w-3.5" />Dar de baja</button> : null}</div></td></tr>)}{!loading && inventory.length === 0 ? <tr><td colSpan={4} className="px-3 py-8 text-center text-slate-500">No hay inventario dañado, en reparación o perdido.</td></tr> : null}</tbody></table></div></section>

    <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-semibold text-slate-950">Historial de devoluciones</h2><div className="mt-4 space-y-3">{records.map((record) => <div key={record.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><div className="font-medium text-slate-900">{record.operation.name}</div><div className="text-xs text-slate-500">{new Date(record.returnedAt).toLocaleString("es-AR")} · {record.responsibleName}</div></div><div className="mt-3 grid gap-2 text-xs text-slate-600 md:grid-cols-2">{record.items.map((item) => <div key={item.id}>{item.nameSnapshot} · {item.source === "OWNED" ? "Propio" : "Externo"} · OK {item.returnedOkQuantity} · Dañado {item.damagedQuantity} · Perdido {item.lostQuantity}</div>)}</div></div>)}{!loading && records.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay devoluciones registradas.</p> : null}</div></section>
  </div>;
}
