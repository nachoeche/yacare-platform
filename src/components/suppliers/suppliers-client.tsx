"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Pencil, Plus, Search, Trash2, UserPlus } from "lucide-react";
import { Dialog } from "@/components/ui/overlays";
import { DeleteConfirmDialog } from "@/components/ui/delete-confirm-dialog";

type Contact = {
  id: string;
  name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  isPrimary: boolean;
  notes: string | null;
};

type Supplier = {
  id: string;
  legalName: string;
  tradeName: string | null;
  taxId: string | null;
  fiscalCondition: string;
  classification: string;
  status: "ACTIVE" | "INACTIVE";
  address: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  country: string | null;
  bankName: string | null;
  bankAccountType: string | null;
  bankAccountNumber: string | null;
  bankCbu: string | null;
  bankAlias: string | null;
  notes: string | null;
  contacts: Contact[];
  _count: { subrentals: number };
};

const empty = {
  legalName: "",
  tradeName: "",
  taxId: "",
  fiscalCondition: "OTHER",
  classification: "OTHER",
  status: "ACTIVE",
  address: "",
  city: "",
  province: "",
  postalCode: "",
  country: "Argentina",
  bankName: "",
  bankAccountType: "",
  bankAccountNumber: "",
  bankCbu: "",
  bankAlias: "",
  notes: "",
  contactName: "",
  contactRole: "",
  contactEmail: "",
  contactPhone: "",
};

type SupplierForm = typeof empty;

type ContactForm = {
  name: string;
  role: string;
  email: string;
  phone: string;
  isPrimary: boolean;
  notes: string;
};

const emptyContact: ContactForm = {
  name: "",
  role: "",
  email: "",
  phone: "",
  isPrimary: false,
  notes: "",
};

const cls: Record<string, string> = {
  GOODS: "Bienes",
  SERVICES: "Servicios",
  RENTAL: "Subalquiler",
  LOGISTICS: "Logística",
  MIXED: "Mixto",
  OTHER: "Otros",
};

const fiscal: Record<string, string> = {
  RESPONSABLE_INSCRIPTO: "Responsable Inscripto",
  MONOTRIBUTO: "Monotributo",
  EXENTO: "Exento",
  CONSUMIDOR_FINAL: "Consumidor Final",
  OTHER: "Otro",
};

function supplierToForm(supplier?: Supplier): SupplierForm {
  if (!supplier) return { ...empty };

  return {
    ...empty,
    legalName: supplier.legalName,
    tradeName: supplier.tradeName ?? "",
    taxId: supplier.taxId ?? "",
    fiscalCondition: supplier.fiscalCondition,
    classification: supplier.classification,
    status: supplier.status,
    address: supplier.address ?? "",
    city: supplier.city ?? "",
    province: supplier.province ?? "",
    postalCode: supplier.postalCode ?? "",
    country: supplier.country ?? "",
    bankName: supplier.bankName ?? "",
    bankAccountType: supplier.bankAccountType ?? "",
    bankAccountNumber: supplier.bankAccountNumber ?? "",
    bankCbu: supplier.bankCbu ?? "",
    bankAlias: supplier.bankAlias ?? "",
    notes: supplier.notes ?? "",
  };
}

export function SuppliersClient({ initialSuppliers }: { initialSuppliers: Supplier[] }) {
  const [items, setItems] = useState(initialSuppliers);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [form, setForm] = useState<SupplierForm>({ ...empty });
  const [contactFor, setContactFor] = useState<Supplier | null>(null);
  const [contact, setContact] = useState<ContactForm>({ ...emptyContact });
  const [msg, setMsg] = useState("");
  const [contactError, setContactError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingContact, setSavingContact] = useState(false);

  const filtered = useMemo(
    () =>
      items.filter((supplier) =>
        `${supplier.legalName} ${supplier.tradeName ?? ""} ${supplier.taxId ?? ""}`
          .toLowerCase()
          .includes(q.toLowerCase()),
      ),
    [items, q],
  );

  const originalForm = supplierToForm(editing ?? undefined);
  const dirty = JSON.stringify(form) !== JSON.stringify(originalForm);
  const contactDirty = JSON.stringify(contact) !== JSON.stringify(emptyContact);

  async function refresh() {
    const response = await fetch("/api/suppliers");
    if (!response.ok) throw new Error("No se pudo actualizar la lista de proveedores.");
    const data = await response.json();
    setItems(data.suppliers);
  }

  function start(supplier?: Supplier) {
    setEditing(supplier ?? null);
    setForm(supplierToForm(supplier));
    setMsg("");
    setOpen(true);
  }

  function startContact(supplier: Supplier) {
    setContactFor(supplier);
    setContact({ ...emptyContact });
    setContactError("");
  }

  async function save() {
    if (saving) return;
    setSaving(true);
    setMsg("");
    try {
      const response = await fetch(
        editing ? `/api/suppliers/${editing.id}` : "/api/suppliers",
        {
          method: editing ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo guardar el proveedor.");
      await refresh();
      setOpen(false);
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "No se pudo guardar el proveedor.");
    } finally {
      setSaving(false);
    }
  }

  function remove(supplier: Supplier) {
    setDeleteError("");
    setDeleteTarget(supplier);
  }

  async function confirmRemove() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/suppliers/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo eliminar.");
      setDeleteTarget(null);
      await refresh();
    } catch (error) {
      setDeleteError(error instanceof Error ? error.message : "No se pudo eliminar.");
    } finally {
      setDeleting(false);
    }
  }

  async function addContact() {
    if (!contactFor || savingContact) return;
    setSavingContact(true);
    setContactError("");
    try {
      const response = await fetch(`/api/suppliers/${contactFor.id}/contacts`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(contact),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo agregar el contacto.");
      await refresh();
      setContactFor(null);
      setContact({ ...emptyContact });
    } catch (error) {
      setContactError(error instanceof Error ? error.message : "No se pudo agregar el contacto.");
    } finally {
      setSavingContact(false);
    }
  }

  async function deleteContact(supplierId: string, contactId: string) {
    try {
      const response = await fetch(`/api/suppliers/${supplierId}/contacts/${contactId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo eliminar el contacto.");
      await refresh();
      setEditing((current) =>
        current
          ? { ...current, contacts: current.contacts.filter((item) => item.id !== contactId) }
          : current,
      );
    } catch (error) {
      setMsg(error instanceof Error ? error.message : "No se pudo eliminar el contacto.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-700">Compras</p>
          <h1 className="text-3xl font-bold text-slate-950">Proveedores</h1>
          <p className="mt-1 text-slate-600">Maestro para compras, gastos y subalquileres.</p>
        </div>
        <button
          type="button"
          onClick={() => start()}
          className="flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Nuevo proveedor
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder="Buscar por razón social, nombre comercial o CUIT..."
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="p-4">Proveedor</th>
              <th>CUIT</th>
              <th>Clasificación</th>
              <th>Contacto</th>
              <th>Estado</th>
              <th className="pr-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((supplier) => (
              <tr key={supplier.id}>
                <td className="p-4">
                  <div className="font-semibold text-slate-900">{supplier.legalName}</div>
                  <div className="text-xs text-slate-500">
                    {supplier.tradeName || "Sin nombre comercial"}
                  </div>
                </td>
                <td>{supplier.taxId || "—"}</td>
                <td>{cls[supplier.classification] || supplier.classification}</td>
                <td>{supplier.contacts[0]?.name || "—"}</td>
                <td>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      supplier.status === "ACTIVE"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {supplier.status === "ACTIVE" ? "Activo" : "Inactivo"}
                  </span>
                </td>
                <td className="pr-4">
                  <div className="flex justify-end gap-1">
                    <button
                      type="button"
                      title="Agregar contacto"
                      aria-label={`Agregar contacto a ${supplier.legalName}`}
                      onClick={() => startContact(supplier)}
                      className="p-2 text-slate-600"
                    >
                      <UserPlus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Editar"
                      aria-label={`Editar ${supplier.legalName}`}
                      onClick={() => start(supplier)}
                      className="p-2 text-slate-600"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      title="Eliminar"
                      aria-label={`Eliminar ${supplier.legalName}`}
                      onClick={() => remove(supplier)}
                      className="p-2 text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <Modal
          title={editing ? "Editar proveedor" : "Nuevo proveedor"}
          close={() => setOpen(false)}
          dirty={dirty}
          pending={saving}
          footer={(requestClose) => (
            <>
              <button type="button" onClick={requestClose} disabled={saving} className="rounded-xl border px-4 py-2">
                Cancelar
              </button>
              <button type="button" onClick={() => void save()} disabled={saving} className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
                {saving ? "Guardando..." : "Guardar"}
              </button>
            </>
          )}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Razón social *" v={form.legalName} set={(value) => setForm({ ...form, legalName: value })} />
            <Field label="Nombre comercial" v={form.tradeName} set={(value) => setForm({ ...form, tradeName: value })} />
            <Field label="CUIT" v={form.taxId} set={(value) => setForm({ ...form, taxId: value })} />
            <Select label="Condición fiscal" v={form.fiscalCondition} set={(value) => setForm({ ...form, fiscalCondition: value })} options={fiscal} />
            <Select label="Clasificación" v={form.classification} set={(value) => setForm({ ...form, classification: value })} options={cls} />
            <Select label="Estado" v={form.status} set={(value) => setForm({ ...form, status: value })} options={{ ACTIVE: "Activo", INACTIVE: "Inactivo" }} />
            <Field label="Dirección" v={form.address} set={(value) => setForm({ ...form, address: value })} />
            <Field label="Ciudad" v={form.city} set={(value) => setForm({ ...form, city: value })} />
            <Field label="Provincia" v={form.province} set={(value) => setForm({ ...form, province: value })} />
            <Field label="Código postal" v={form.postalCode} set={(value) => setForm({ ...form, postalCode: value })} />
            <Field label="Banco" v={form.bankName} set={(value) => setForm({ ...form, bankName: value })} />
            <Field label="Tipo de cuenta" v={form.bankAccountType} set={(value) => setForm({ ...form, bankAccountType: value })} />
            <Field label="Número de cuenta" v={form.bankAccountNumber} set={(value) => setForm({ ...form, bankAccountNumber: value })} />
            <Field label="CBU / CVU" v={form.bankCbu} set={(value) => setForm({ ...form, bankCbu: value })} />
            <Field label="Alias" v={form.bankAlias} set={(value) => setForm({ ...form, bankAlias: value })} />
            {!editing && (
              <>
                <Field label="Contacto principal" v={form.contactName} set={(value) => setForm({ ...form, contactName: value })} />
                <Field label="Rol del contacto" v={form.contactRole} set={(value) => setForm({ ...form, contactRole: value })} />
                <Field label="Email" v={form.contactEmail} set={(value) => setForm({ ...form, contactEmail: value })} />
                <Field label="Teléfono" v={form.contactPhone} set={(value) => setForm({ ...form, contactPhone: value })} />
              </>
            )}
          </div>

          {editing && (
            <div className="mt-5 rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">Contactos</h3>
                  <p className="text-xs text-slate-500">Personas de referencia del proveedor.</p>
                </div>
                <button type="button" onClick={() => startContact(editing)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700">
                  Agregar contacto
                </button>
              </div>
              <div className="space-y-2">
                {editing.contacts.length ? (
                  editing.contacts.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2">
                      <div>
                        <div className="font-medium text-slate-900">
                          {item.name}{item.isPrimary ? " · Principal" : ""}
                        </div>
                        <div className="text-xs text-slate-500">
                          {[item.role, item.email, item.phone].filter(Boolean).join(" · ") || "Sin datos adicionales"}
                        </div>
                      </div>
                      <button type="button" title="Eliminar contacto" onClick={() => void deleteContact(editing.id, item.id)} className="p-2 text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-500">Sin contactos cargados.</p>
                )}
              </div>
            </div>
          )}

          <label className="mt-4 block text-sm font-medium text-slate-700">
            Notas
            <textarea
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              className="mt-1 min-h-24 w-full rounded-xl border border-slate-200 p-3"
            />
          </label>
          {msg && <p role="alert" className="mt-3 text-sm text-red-600">{msg}</p>}
        </Modal>
      )}

      {contactFor && (
        <Modal
          title={`Nuevo contacto · ${contactFor.legalName}`}
          close={() => setContactFor(null)}
          size="lg"
          dirty={contactDirty}
          pending={savingContact}
          footer={(requestClose) => (
            <>
              <button type="button" onClick={requestClose} disabled={savingContact} className="rounded-xl border px-4 py-2">
                Cancelar
              </button>
              <button type="button" onClick={() => void addContact()} disabled={savingContact} className="rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50">
                {savingContact ? "Agregando..." : "Agregar"}
              </button>
            </>
          )}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Nombre *" v={contact.name} set={(value) => setContact({ ...contact, name: value })} />
            <Field label="Rol / área" v={contact.role} set={(value) => setContact({ ...contact, role: value })} />
            <Field label="Email" v={contact.email} set={(value) => setContact({ ...contact, email: value })} />
            <Field label="Teléfono" v={contact.phone} set={(value) => setContact({ ...contact, phone: value })} />
          </div>
          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={contact.isPrimary} onChange={(event) => setContact({ ...contact, isPrimary: event.target.checked })} />
            Contacto principal
          </label>
          {contactError && <p role="alert" className="mt-3 text-sm text-red-600">{contactError}</p>}
        </Modal>
      )}

      <DeleteConfirmDialog
        open={!!deleteTarget}
        title="Eliminar proveedor"
        description={`¿Eliminar ${deleteTarget?.legalName ?? "este proveedor"}? Esta acción no se puede deshacer.`}
        pending={deleting}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}

function Field({ label, v, set }: { label: string; v: string; set: (value: string) => void }) {
  return (
    <label className="text-sm font-medium text-slate-700">
      {label}
      <input
        value={v}
        onChange={(event) => set(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"
      />
    </label>
  );
}

function Select({ label, v, set, options }: { label: string; v: string; set: (value: string) => void; options: Record<string, string> }) {
  return (
    <label className="text-sm font-medium text-slate-700">
      {label}
      <select
        value={v}
        onChange={(event) => set(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5"
      >
        {Object.entries(options).map(([key, text]) => (
          <option key={key} value={key}>{text}</option>
        ))}
      </select>
    </label>
  );
}

// The shared Dialog already accepts a function as footer. Preserve that contract
// in this local adapter so Cancel uses the guarded close handler.
function Modal({
  title,
  close,
  children,
  footer,
  dirty = false,
  pending = false,
  size = "xl",
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  footer?: ReactNode | ((requestClose: () => void) => ReactNode);
  dirty?: boolean;
  pending?: boolean;
  size?: "lg" | "xl";
}) {
  return (
    <Dialog
      open
      title={title}
      onClose={close}
      size={size}
      dirty={dirty}
      pending={pending}
      footer={footer}
    >
      {children}
    </Dialog>
  );
}
