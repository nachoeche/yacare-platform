"use client";

import { Pencil, Plus, Search, Trash2, Truck, X } from "lucide-react";
import { useMemo, useState } from "react";

type Vehicle = {
  id: string;
  name: string;
  plate: string | null;
  type: string;
  brand?: string | null;
  model?: string | null;
  dimensions?: string | null;
  capacity?: string | null;
  notes?: string | null;
  isActive: boolean;
};

type Carrier = {
  id: string;
  name: string;
  legalName: string | null;
  taxId: string | null;
  phone: string | null;
  type: "INTERNAL" | "EXTERNAL";
  paymentMethod: string | null;
  paymentTerms: string | null;
  bankName: string | null;
  bankCbu: string | null;
  bankAlias: string | null;
  notes: string | null;
  isActive: boolean;
  vehicles: Vehicle[];
};

type CarrierForm = {
  name: string;
  legalName: string;
  taxId: string;
  phone: string;
  type: "INTERNAL" | "EXTERNAL";
  paymentMethod: string;
  paymentTerms: string;
  bankName: string;
  bankCbu: string;
  bankAlias: string;
  notes: string;
  isActive: boolean;
};

type VehicleForm = {
  name: string;
  plate: string;
  type: "CAR" | "VAN" | "TRUCK" | "MOTORCYCLE" | "TRAILER" | "OTHER";
  brand: string;
  model: string;
  dimensions: string;
  capacity: string;
  notes: string;
  isActive: boolean;
};

const inputClass =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const labelClass = "space-y-1.5 text-sm font-medium text-slate-700";

const emptyCarrierForm: CarrierForm = {
  name: "",
  legalName: "",
  taxId: "",
  phone: "",
  type: "EXTERNAL",
  paymentMethod: "",
  paymentTerms: "",
  bankName: "",
  bankCbu: "",
  bankAlias: "",
  notes: "",
  isActive: true,
};

const emptyVehicleForm: VehicleForm = {
  name: "",
  plate: "",
  type: "OTHER",
  brand: "",
  model: "",
  dimensions: "",
  capacity: "",
  notes: "",
  isActive: true,
};

function carrierToForm(carrier: Carrier): CarrierForm {
  return {
    name: carrier.name,
    legalName: carrier.legalName ?? "",
    taxId: carrier.taxId ?? "",
    phone: carrier.phone ?? "",
    type: carrier.type,
    paymentMethod: carrier.paymentMethod ?? "",
    paymentTerms: carrier.paymentTerms ?? "",
    bankName: carrier.bankName ?? "",
    bankCbu: carrier.bankCbu ?? "",
    bankAlias: carrier.bankAlias ?? "",
    notes: carrier.notes ?? "",
    isActive: carrier.isActive,
  };
}

function vehicleTypeLabel(value: string) {
  return (
    {
      CAR: "Auto",
      VAN: "Utilitario",
      TRUCK: "Camión",
      MOTORCYCLE: "Moto",
      TRAILER: "Acoplado",
      OTHER: "Otro",
    } as Record<string, string>
  )[value] ?? value;
}

export function CarriersClient({ initialCarriers }: { initialCarriers: Carrier[] }) {
  const [carriers, setCarriers] = useState(initialCarriers);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [carrierDialog, setCarrierDialog] = useState<{ mode: "create" | "edit"; carrier: Carrier | null } | null>(null);
  const [vehicleCarrier, setVehicleCarrier] = useState<Carrier | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return carriers;
    return carriers.filter((carrier) =>
      [carrier.name, carrier.legalName, carrier.taxId, carrier.phone]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(query)),
    );
  }, [carriers, search]);

  async function reload() {
    const response = await fetch("/api/carriers", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "No se pudieron cargar los transportistas.");
      return;
    }
    setCarriers(data.carriers);
    setError(null);
  }

  async function removeCarrier(carrier: Carrier) {
    if (!confirm(`¿Eliminar definitivamente a ${carrier.name}?`)) return;
    const response = await fetch(`/api/carriers/${carrier.id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "No se pudo eliminar el transportista.");
      return;
    }
    await reload();
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-emerald-700">Logística</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Transportistas</h1>
          <p className="mt-2 text-sm text-slate-500">Gestioná transportistas propios o externos y sus vehículos.</p>
        </div>
        <button
          onClick={() => setCarrierDialog({ mode: "create", carrier: null })}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" />
          Nuevo transportista
        </button>
      </div>

      {error ? <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <div className="relative max-w-xl">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre, razón social, CUIT o teléfono..."
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filtered.map((carrier) => (
            <div key={carrier.id} className="p-5 transition hover:bg-slate-50/50">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                      <Truck className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-slate-950">{carrier.name}</h2>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${carrier.type === "INTERNAL" ? "bg-blue-50 text-blue-700" : "bg-violet-50 text-violet-700"}`}>
                          {carrier.type === "INTERNAL" ? "Propio" : "Externo"}
                        </span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${carrier.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                          {carrier.isActive ? "Activo" : "Inactivo"}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{carrier.legalName || "Sin razón social"}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-slate-600">
                    <span><span className="font-medium text-slate-700">CUIT:</span> {carrier.taxId || "-"}</span>
                    <span><span className="font-medium text-slate-700">Teléfono:</span> {carrier.phone || "-"}</span>
                    <span><span className="font-medium text-slate-700">Vehículos:</span> {carrier.vehicles.length}</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setCarrierDialog({ mode: "edit", carrier })}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </button>
                  <button
                    onClick={() => setVehicleCarrier(carrier)}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                  >
                    <Plus className="h-4 w-4" />
                    Agregar vehículo
                  </button>
                  <button
                    title="Eliminar transportista"
                    onClick={() => void removeCarrier(carrier)}
                    className="rounded-xl border border-rose-200 bg-white p-2.5 text-rose-600 transition hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {carrier.vehicles.map((vehicle) => (
                  <div key={vehicle.id} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-900">{vehicle.name}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          {vehicle.plate || "Sin patente"} · {vehicleTypeLabel(vehicle.type)}
                        </div>
                        {(vehicle.dimensions || vehicle.capacity) ? <div className="mt-1 text-xs text-slate-500">{[vehicle.dimensions, vehicle.capacity].filter(Boolean).join(" · ")}</div> : null}
                      </div>
                      <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${vehicle.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-200 text-slate-500"}`}>
                        {vehicle.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                  </div>
                ))}
                {carrier.vehicles.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-4 text-sm text-slate-400">Sin vehículos vinculados.</div>
                ) : null}
              </div>
            </div>
          ))}

          {filtered.length === 0 ? (
            <div className="px-5 py-14 text-center text-sm text-slate-500">No hay transportistas para mostrar.</div>
          ) : null}
        </div>
      </div>

      {carrierDialog ? (
        <CarrierDialog
          carrier={carrierDialog.carrier}
          onClose={() => setCarrierDialog(null)}
          onSaved={async () => {
            setCarrierDialog(null);
            await reload();
          }}
        />
      ) : null}

      {vehicleCarrier ? (
        <VehicleDialog
          carrier={vehicleCarrier}
          onClose={() => setVehicleCarrier(null)}
          onSaved={async () => {
            setVehicleCarrier(null);
            await reload();
          }}
        />
      ) : null}
    </div>
  );
}

function CarrierDialog({ carrier, onClose, onSaved }: { carrier: Carrier | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState<CarrierForm>(carrier ? carrierToForm(carrier) : emptyCarrierForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [initialVehicle, setInitialVehicle] = useState<VehicleForm>({ ...emptyVehicleForm, type: "TRUCK" });

  function set<K extends keyof CarrierForm>(key: K, value: CarrierForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function setInitialVehicleField<K extends keyof VehicleForm>(key: K, value: VehicleForm[K]) {
    setInitialVehicle((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(carrier ? `/api/carriers/${carrier.id}` : "/api/carriers", {
        method: carrier ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el transportista.");

      const hasInitialVehicle = !carrier && [initialVehicle.model, initialVehicle.plate, initialVehicle.dimensions, initialVehicle.capacity].some((value) => value.trim());
      if (hasInitialVehicle) {
        const vehicleName = initialVehicle.model.trim() || initialVehicle.plate.trim() || "Vehículo";
        const vehicleResponse = await fetch(`/api/carriers/${data.carrier.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...initialVehicle, name: vehicleName, type: "TRUCK" }),
        });
        const vehicleData = await vehicleResponse.json();
        if (!vehicleResponse.ok) throw new Error(vehicleData.error ?? "El transportista se creó, pero no se pudo guardar el vehículo inicial.");
      }

      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el transportista.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">{carrier ? "Editar transportista" : "Nuevo transportista"}</h2>
            <p className="mt-1 text-sm text-slate-500">Datos comerciales, operativos y de pago.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-2 xl:grid-cols-4">
          <label className={`${labelClass} xl:col-span-2`}>Nombre y apellido / razón social <span className="text-rose-500">*</span><input autoFocus className={inputClass} value={form.name} onChange={(event) => set("name", event.target.value)} /></label>
          <label className={labelClass}>CUIT<input className={inputClass} value={form.taxId} onChange={(event) => set("taxId", event.target.value)} placeholder="XX-XXXXXXXX-X" /><span className="block text-xs font-normal text-slate-400">Formato XX-XXXXXXXX-X.</span></label>
          <label className={labelClass}>Teléfono<input className={inputClass} value={form.phone} onChange={(event) => set("phone", event.target.value)} /></label>

          <label className={labelClass}>Tipo<select className={inputClass} value={form.type} onChange={(event) => set("type", event.target.value as CarrierForm["type"])}><option value="INTERNAL">Propio</option><option value="EXTERNAL">Externo</option></select></label>
          <label className={`${labelClass} xl:col-span-2`}>Razón social legal<input className={inputClass} value={form.legalName} onChange={(event) => set("legalName", event.target.value)} placeholder="Opcional si difiere del nombre comercial" /></label>
          <label className={labelClass}>Estado<select className={inputClass} value={form.isActive ? "ACTIVE" : "INACTIVE"} onChange={(event) => set("isActive", event.target.value === "ACTIVE")}><option value="ACTIVE">Activo</option><option value="INACTIVE">Inactivo</option></select></label>

          {!carrier ? (<>
            <div className="xl:col-span-4 mt-1 border-t border-slate-100 pt-5">
              <h3 className="font-semibold text-slate-900">Vehículo inicial <span className="text-sm font-normal text-slate-400">(opcional)</span></h3>
              <p className="mt-1 text-xs text-slate-500">Podés cargar el camión principal ahora y agregar otros vehículos después.</p>
            </div>
            <label className={labelClass}>Modelo de camión<input className={inputClass} value={initialVehicle.model} onChange={(event) => setInitialVehicleField("model", event.target.value)} placeholder="Ej. Iveco Daily" /></label>
            <label className={labelClass}>Patente<input className={inputClass} value={initialVehicle.plate} onChange={(event) => setInitialVehicleField("plate", event.target.value.toUpperCase())} /></label>
            <label className={labelClass}>Dimensiones de la caja<input className={inputClass} value={initialVehicle.dimensions} onChange={(event) => setInitialVehicleField("dimensions", event.target.value)} placeholder="Ej. 4,20 × 2,10 × 2,20 m" /></label>
            <label className={labelClass}>Capacidad de carga<input className={inputClass} value={initialVehicle.capacity} onChange={(event) => setInitialVehicleField("capacity", event.target.value)} placeholder="Ej. 3.500 kg" /></label>
          </>) : null}

          <div className="xl:col-span-4 mt-1 border-t border-slate-100 pt-5">
            <h3 className="font-semibold text-slate-900">Datos de pago</h3>
            <p className="mt-1 text-xs text-slate-500">Información administrativa para transportistas externos o servicios tercerizados.</p>
          </div>
          <label className={`${labelClass} xl:col-span-2`}>CBU / CVU<input className={inputClass} value={form.bankCbu} onChange={(event) => set("bankCbu", event.target.value)} placeholder="22 números" /></label>
          <label className={labelClass}>Alias<input className={inputClass} value={form.bankAlias} onChange={(event) => set("bankAlias", event.target.value)} /></label>
          <label className={labelClass}>Banco<input className={inputClass} value={form.bankName} onChange={(event) => set("bankName", event.target.value)} /></label>
          <label className={labelClass}>Forma de pago<input className={inputClass} value={form.paymentMethod} onChange={(event) => set("paymentMethod", event.target.value)} placeholder="Transferencia, efectivo..." /></label>
          <label className={`${labelClass} xl:col-span-3`}>Condiciones de pago<input className={inputClass} value={form.paymentTerms} onChange={(event) => set("paymentTerms", event.target.value)} placeholder="Contado, 15 días..." /></label>
          <label className={`${labelClass} xl:col-span-4`}>Observaciones<textarea className="min-h-28 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" value={form.notes} onChange={(event) => set("notes", event.target.value)} /></label>

          {error ? <div className="xl:col-span-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">Cancelar</button>
          <button disabled={saving || !form.name.trim()} onClick={() => void save()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Guardando..." : "Guardar"}</button>
        </div>
      </div>
    </div>
  );
}

function VehicleDialog({ carrier, onClose, onSaved }: { carrier: Carrier; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [form, setForm] = useState<VehicleForm>(emptyVehicleForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof VehicleForm>(key: K, value: VehicleForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    if (!form.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch(`/api/carriers/${carrier.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "No se pudo guardar el vehículo.");
      await onSaved();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo guardar el vehículo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">Agregar vehículo</h2>
            <p className="mt-1 text-sm text-slate-500">Transportista: {carrier.name}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"><X className="h-5 w-5" /></button>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-2">
          <label className={labelClass}>Nombre<input autoFocus className={inputClass} value={form.name} onChange={(event) => set("name", event.target.value)} placeholder="Camión 1, Utilitario Norte..." /></label>
          <label className={labelClass}>Patente<input className={inputClass} value={form.plate} onChange={(event) => set("plate", event.target.value)} /></label>
          <label className={labelClass}>Tipo<select className={inputClass} value={form.type} onChange={(event) => set("type", event.target.value as VehicleForm["type"])}><option value="CAR">Auto</option><option value="VAN">Utilitario</option><option value="TRUCK">Camión</option><option value="MOTORCYCLE">Moto</option><option value="TRAILER">Acoplado</option><option value="OTHER">Otro</option></select></label>
          <label className={labelClass}>Estado<select className={inputClass} value={form.isActive ? "ACTIVE" : "INACTIVE"} onChange={(event) => set("isActive", event.target.value === "ACTIVE")}><option value="ACTIVE">Activo</option><option value="INACTIVE">Inactivo</option></select></label>
          <label className={labelClass}>Marca<input className={inputClass} value={form.brand} onChange={(event) => set("brand", event.target.value)} /></label>
          <label className={labelClass}>Modelo<input className={inputClass} value={form.model} onChange={(event) => set("model", event.target.value)} /></label>
          <label className={labelClass}>Dimensiones de la caja<input className={inputClass} value={form.dimensions} onChange={(event) => set("dimensions", event.target.value)} placeholder="Ej. 4,20 × 2,10 × 2,20 m" /></label>
          <label className={labelClass}>Capacidad<input className={inputClass} value={form.capacity} onChange={(event) => set("capacity", event.target.value)} placeholder="Ej. 1.500 kg / 20 m³" /></label>
          <label className={`${labelClass} md:col-span-2`}>Notas<textarea className="min-h-24 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" value={form.notes} onChange={(event) => set("notes", event.target.value)} /></label>
          {error ? <div className="md:col-span-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div> : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-4">
          <button onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">Cancelar</button>
          <button disabled={saving || !form.name.trim()} onClick={() => void save()} className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Guardando..." : "Guardar vehículo"}</button>
        </div>
      </div>
    </div>
  );
}
