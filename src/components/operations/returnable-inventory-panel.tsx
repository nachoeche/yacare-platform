"use client";

import { useCallback, useEffect, useState } from "react";
import { PackageCheck, RotateCcw, Truck, TriangleAlert, Wrench } from "lucide-react";

type StateQuantities = {
  WAREHOUSE: number;
  PREPARED: number;
  DELIVERED: number;
  RETURNED: number;
  DAMAGED: number;
  IN_REPAIR: number;
  LOST: number;
  WRITTEN_OFF: number;
};

type ProductLifecycle = {
  catalogItemId: string;
  name: string;
  sku: string | null;
  unit: string | null;
  reservationStatus: string;
  reservedQuantity: number;
  operationStates: StateQuantities;
  globalStates: StateQuantities;
};

type LifecycleResponse = {
  operation: {
    id: string;
    name: string;
    status: string;
    confirmedAt: string | null;
  };
  products: ProductLifecycle[];
};

type Action =
  | "PREPARE"
  | "DELIVER"
  | "RETURN"
  | "RESTOCK"
  | "DAMAGED_RETURN"
  | "LOSS";

const actionLabels: Record<Action, string> = {
  PREPARE: "Preparar",
  DELIVER: "Entregar",
  RETURN: "Registrar devolución",
  RESTOCK: "Reingresar al depósito",
  DAMAGED_RETURN: "Devolución dañada",
  LOSS: "Registrar pérdida",
};

export function ReturnableInventoryPanel({
  operationId,
  canManage,
}: {
  operationId: string;
  canManage: boolean;
}) {
  const [data, setData] = useState<LifecycleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [quantities, setQuantities] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch(`/api/operations/${operationId}/returnables`, {
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo cargar el inventario retornable.");
      setData(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cargar el inventario retornable.");
    } finally {
      setLoading(false);
    }
  }, [operationId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function apply(product: ProductLifecycle, action: Action) {
    const key = `${product.catalogItemId}:${action}`;
    const quantity = Number(quantities[product.catalogItemId] || "1");

    if (!Number.isFinite(quantity) || quantity <= 0) {
      setError("Ingresá una cantidad mayor a cero.");
      return;
    }

    setPending(key);
    setError(null);

    try {
      const response = await fetch(`/api/operations/${operationId}/returnables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          catalogItemId: product.catalogItemId,
          action,
          quantity,
        }),
      });

      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "No se pudo registrar el movimiento.");
      setData(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo registrar el movimiento.");
    } finally {
      setPending(null);
    }
  }

  if (loading) {
    return (
      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <p className="text-sm text-slate-500">Cargando inventario retornable...</p>
      </section>
    );
  }

  if (!data || data.products.length === 0) return null;

  return (
    <section className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
      <div className="border-b border-neutral-200 p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Inventario retornable</h2>
            <p className="mt-1 text-sm text-slate-500">
              La reserva comercial no mueve stock físico. Preparación, entrega y devolución se registran por separado.
            </p>
          </div>
          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
            Ciclo físico
          </span>
        </div>
      </div>

      {error ? (
        <div className="mx-5 mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <div className="divide-y divide-neutral-100">
        {data.products.map((product) => {
          const s = product.operationStates;
          const g = product.globalStates;
          const maxPrepare = Math.max(
            0,
            product.reservedQuantity - s.PREPARED - s.DELIVERED - s.RETURNED
          );

          return (
            <div key={product.catalogItemId} className="p-5">
              <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                <div className="min-w-0">
                  <p className="font-medium text-slate-950">{product.name}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {product.sku || "Sin SKU"} · Reserva {formatQty(product.reservedQuantity)} {product.unit || "u."}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  <State label="Depósito" value={g.WAREHOUSE} />
                  <State label="Preparado" value={s.PREPARED} />
                  <State label="Entregado" value={s.DELIVERED} />
                  <State label="Devuelto" value={s.RETURNED} />
                  <State label="Dañado" value={g.DAMAGED} tone="amber" />
                  <State label="Perdido" value={g.LOST} tone="red" />
                </div>
              </div>

              {canManage && data.operation.status !== "CANCELLED" ? (
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={quantities[product.catalogItemId] ?? "1"}
                    onChange={(event) =>
                      setQuantities((current) => ({
                        ...current,
                        [product.catalogItemId]: event.target.value,
                      }))
                    }
                    className="h-9 w-24 rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-emerald-600"
                    aria-label={`Cantidad para ${product.name}`}
                  />

                  <ActionButton
                    label={actionLabels.PREPARE}
                    icon={<PackageCheck size={15} />}
                    disabled={
                      product.reservationStatus !== "RESERVED" ||
                      maxPrepare <= 0 ||
                      data.operation.status === "COMPLETED"
                    }
                    pending={pending === `${product.catalogItemId}:PREPARE`}
                    onClick={() => apply(product, "PREPARE")}
                  />
                  <ActionButton
                    label={actionLabels.DELIVER}
                    icon={<Truck size={15} />}
                    disabled={
                      product.reservationStatus !== "RESERVED" ||
                      s.PREPARED <= 0 ||
                      data.operation.status === "COMPLETED"
                    }
                    pending={pending === `${product.catalogItemId}:DELIVER`}
                    onClick={() => apply(product, "DELIVER")}
                  />
                  <ActionButton
                    label={actionLabels.RETURN}
                    icon={<RotateCcw size={15} />}
                    disabled={product.reservationStatus !== "RESERVED" || s.DELIVERED <= 0}
                    pending={pending === `${product.catalogItemId}:RETURN`}
                    onClick={() => apply(product, "RETURN")}
                  />
                  <ActionButton
                    label={actionLabels.RESTOCK}
                    icon={<PackageCheck size={15} />}
                    disabled={s.RETURNED + s.PREPARED <= 0}
                    pending={pending === `${product.catalogItemId}:RESTOCK`}
                    onClick={() => apply(product, "RESTOCK")}
                  />
                  <ActionButton
                    label={actionLabels.DAMAGED_RETURN}
                    icon={<Wrench size={15} />}
                    disabled={product.reservationStatus !== "RESERVED" || s.DELIVERED <= 0}
                    pending={pending === `${product.catalogItemId}:DAMAGED_RETURN`}
                    onClick={() => apply(product, "DAMAGED_RETURN")}
                  />
                  <ActionButton
                    label={actionLabels.LOSS}
                    icon={<TriangleAlert size={15} />}
                    disabled={
                      product.reservationStatus !== "RESERVED" ||
                      s.DELIVERED + s.PREPARED <= 0
                    }
                    pending={pending === `${product.catalogItemId}:LOSS`}
                    onClick={() => apply(product, "LOSS")}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function State({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: "neutral" | "amber" | "red";
}) {
  const classes =
    tone === "amber"
      ? "bg-amber-50 text-amber-800"
      : tone === "red"
        ? "bg-red-50 text-red-700"
        : "bg-neutral-50 text-slate-700";

  return (
    <div className={`min-w-[82px] rounded-xl px-3 py-2 text-center ${classes}`}>
      <p className="text-[10px] font-medium uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-1 text-sm font-semibold">{formatQty(value)}</p>
    </div>
  );
}

function ActionButton({
  label,
  icon,
  disabled,
  pending,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  disabled: boolean;
  pending: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || pending}
      onClick={onClick}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {icon}
      {pending ? "Guardando..." : label}
    </button>
  );
}

function formatQty(value: number) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: 3 }).format(value);
}
