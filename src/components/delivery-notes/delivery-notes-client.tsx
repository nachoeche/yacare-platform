"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FileDown, Plus, RefreshCcw, Truck, XCircle } from "lucide-react";

type Operation = {
  id: string;
  name: string;
  logisticsStatus: string;
  client: { id: string; name: string } | null;
  products: Array<{ catalogItemId: string; name: string; needed: number; prepared: number; pending: number }>;
};

type NoteItem = {
  id: string;
  nameSnapshot: string;
  unitSnapshot: string | null;
  quantity: number;
  deliveredQuantity: number;
  ownedDeliveredQuantity: number;
  externalDeliveredQuantity: number;
};

type CarrierOption = { id: string; name: string; vehicles: Array<{ id: string; name: string; plate: string | null }> };

type DeliveryNote = {
  id: string;
  number: string;
  status: "DRAFT" | "ISSUED" | "DELIVERED" | "VOIDED";
  issuedAt: string;
  carrierName: string | null;
  carrierId?: string | null;
  vehicleId?: string | null;
  notes: string | null;
  voidReason: string | null;
  operation: { id: string; name: string; startsAt: string | null; client: { name: string } | null };
  items: NoteItem[];
  delivery: { deliveredAt: string; responsibleName: string; carrierName: string | null } | null;
};

async function readJson(response: Response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Ocurrió un error inesperado.");
  return data;
}

export function DeliveryNotesClient({ canCreate, canUpdate, canConfirm, canVoid }: { canCreate: boolean; canUpdate: boolean; canConfirm: boolean; canVoid: boolean }) {
  const [notes, setNotes] = useState<DeliveryNote[]>([]);
  const [operations, setOperations] = useState<Operation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [selectedOperationId, setSelectedOperationId] = useState("");
  const [carrierName, setCarrierName] = useState("");
  const [carriers, setCarriers] = useState<CarrierOption[]>([]);
  const [carrierId, setCarrierId] = useState("");
  const [vehicleId, setVehicleId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // The two authorized endpoints are independent. Fetch concurrently so
      // the initial page does not pay for their round trips sequentially.
      const [notesData, optionsData] = await Promise.all([
        fetch("/api/delivery-notes", { cache: "no-store" }).then(readJson),
        canCreate
          ? fetch("/api/delivery-notes/options", { cache: "no-store" }).then(readJson)
          : Promise.resolve(null),
      ]);
      setNotes(notesData.deliveryNotes);
      if (optionsData) {
        setOperations(optionsData.operations ?? []);
        setCarriers(optionsData.carriers ?? []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar la información.");
    } finally {
      setLoading(false);
    }
  }, [canCreate]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const value = search.trim().toLowerCase();
    if (!value) return notes;
    return notes.filter((note) => [note.number, note.operation.name, note.operation.client?.name, note.carrierName].filter(Boolean).some((field) => String(field).toLowerCase().includes(value)));
  }, [notes, search]);

  async function createNote() {
    if (!selectedOperationId) return;
    setCreating(true);
    setError(null);
    try {
      await readJson(await fetch("/api/delivery-notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operationId: selectedOperationId, carrierName: carrierName || null, carrierId: carrierId || null, vehicleId: vehicleId || null }),
      }));
      setSelectedOperationId("");
      setCarrierName("");
      setCarrierId("");
      setVehicleId("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar el remito.");
    } finally {
      setCreating(false);
    }
  }

  async function editDeliveredQuantities(note: DeliveryNote) {
    if (note.status !== "ISSUED") return;
    const updates: Array<{ id: string; deliveredQuantity: number }> = [];
    for (const item of note.items) {
      const raw = window.prompt(`Cantidad entregada de ${item.nameSnapshot} (máx. ${item.quantity})`, String(item.deliveredQuantity));
      if (raw === null) return;
      const value = Number(raw.replace(",", "."));
      if (!Number.isFinite(value) || value < 0 || value > item.quantity) {
        setError(`Cantidad inválida para ${item.nameSnapshot}.`);
        return;
      }
      updates.push({ id: item.id, deliveredQuantity: value });
    }
    try {
      await readJson(await fetch(`/api/delivery-notes/${note.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: updates }),
      }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron actualizar las cantidades.");
    }
  }

  async function confirm(note: DeliveryNote) {
    const responsibleName = window.prompt("Responsable de la entrega");
    if (!responsibleName?.trim()) return;
    const carrier = window.prompt("Transportista (opcional)", note.carrierName ?? "");
    if (!window.confirm(`Confirmar entrega real del remito ${note.number}? Esta acción impactará inventario físico.`)) return;
    try {
      await readJson(await fetch(`/api/delivery-notes/${note.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ responsibleName, carrierName: carrier || null }),
      }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo confirmar la entrega.");
    }
  }

  async function voidNote(note: DeliveryNote) {
    const reason = window.prompt("Motivo de anulación");
    if (!reason?.trim()) return;
    try {
      await readJson(await fetch(`/api/delivery-notes/${note.id}/void`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      }));
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo anular el remito.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">Logística</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-950">Remitos y entregas</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-500">Documentá la salida real de materiales, imprimí el remito y confirmá la entrega con impacto físico de inventario.</p>
        </div>
        <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><RefreshCcw className="h-4 w-4" />Actualizar</button>
      </div>

      {canCreate ? <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:grid-cols-[1fr_1fr_auto]">
        <label className="space-y-2 text-sm"><span className="font-medium text-slate-700">Operación preparada</span><select value={selectedOperationId} onChange={(e) => setSelectedOperationId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2"><option value="">Seleccionar...</option>{operations.filter((op) => op.products.some((product) => product.prepared > 0)).map((op) => <option key={op.id} value={op.id}>{op.name}{op.client ? ` · ${op.client.name}` : ""}</option>)}</select></label>
        <div className="grid gap-2"><label className="space-y-2 text-sm"><span className="font-medium text-slate-700">Transportista (opcional)</span><select value={carrierId} onChange={(e) => { setCarrierId(e.target.value); setVehicleId(""); setCarrierName(""); }} className="w-full rounded-xl border border-slate-200 px-3 py-2"><option value="">Sin maestro / texto libre</option>{carriers.map((carrier) => <option key={carrier.id} value={carrier.id}>{carrier.name}</option>)}</select></label>{carrierId ? <label className="space-y-2 text-sm"><span className="font-medium text-slate-700">Vehículo</span><select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2"><option value="">Sin vehículo</option>{(carriers.find((c) => c.id === carrierId)?.vehicles ?? []).map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}{vehicle.plate ? ` · ${vehicle.plate}` : ""}</option>)}</select></label> : <label className="space-y-2 text-sm"><span className="font-medium text-slate-700">Nombre libre</span><input value={carrierName} onChange={(e) => setCarrierName(e.target.value)} placeholder="Transportista no registrado" className="w-full rounded-xl border border-slate-200 px-3 py-2" /></label>}</div>
        <button disabled={!selectedOperationId || creating} onClick={() => void createNote()} className="inline-flex items-center justify-center gap-2 self-end rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"><Plus className="h-4 w-4" />{creating ? "Generando..." : "Generar remito"}</button>
      </div> : null}

      {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por remito, operación, cliente o transportista..." className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm" />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Remito</th><th className="px-4 py-3">Operación</th><th className="px-4 py-3">Estado</th><th className="px-4 py-3">Cantidades</th><th className="px-4 py-3">Transportista</th><th className="px-4 py-3 text-right">Acciones</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Cargando...</td></tr> : null}
              {!loading && filtered.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No hay remitos.</td></tr> : null}
              {filtered.map((note) => {
                const issued = note.items.reduce((sum, item) => sum + item.quantity, 0);
                const delivered = note.items.reduce((sum, item) => sum + item.deliveredQuantity, 0);
                return <tr key={note.id} className="align-top">
                  <td className="px-4 py-4 font-semibold text-slate-900">{note.number}<div className="mt-1 text-xs font-normal text-slate-500">{new Date(note.issuedAt).toLocaleString("es-AR")}</div></td>
                  <td className="px-4 py-4">{note.operation.name}<div className="mt-1 text-xs text-slate-500">{note.operation.client?.name ?? "Sin cliente"}</div></td>
                  <td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${note.status === "DELIVERED" ? "bg-emerald-100 text-emerald-700" : note.status === "VOIDED" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>{note.status}</span>{note.voidReason ? <div className="mt-2 max-w-48 text-xs text-rose-600">{note.voidReason}</div> : null}</td>
                  <td className="px-4 py-4"><div>Remito: <strong>{issued}</strong></div><div className="mt-1">Entrega: <strong>{delivered}</strong></div>{note.status === "DELIVERED" ? <div className="mt-1 text-xs text-slate-500">Propio {note.items.reduce((s, i) => s + i.ownedDeliveredQuantity, 0)} · Externo {note.items.reduce((s, i) => s + i.externalDeliveredQuantity, 0)}</div> : null}</td>
                  <td className="px-4 py-4">{note.delivery?.carrierName ?? note.carrierName ?? "-"}{note.delivery ? <div className="mt-1 text-xs text-slate-500">Resp.: {note.delivery.responsibleName}</div> : null}</td>
                  <td className="px-4 py-4"><div className="flex flex-wrap justify-end gap-2"><a href={`/api/delivery-notes/${note.id}/pdf`} target="_blank" className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50"><FileDown className="h-3.5 w-3.5" />PDF</a>{note.status === "ISSUED" ? <>{canUpdate ? <button onClick={() => void editDeliveredQuantities(note)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50">Cantidades</button> : null}{canConfirm ? <button onClick={() => void confirm(note)} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white"><Truck className="h-3.5 w-3.5" />Confirmar</button> : null}{canVoid ? <button onClick={() => void voidNote(note)} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"><XCircle className="h-3.5 w-3.5" />Anular</button> : null}</> : null}</div></td>
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
