"use client";

import { Trash2 } from "lucide-react";
import { Button } from "./button";
import { useModalDismiss } from "./use-modal-dismiss";

type Props = {
  open: boolean;
  title: string;
  description: string;
  pending?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void;
};

export function DeleteConfirmDialog({
  open,
  title,
  description,
  pending = false,
  error = null,
  onClose,
  onConfirm,
}: Props) {
  const { handleBackdropMouseDown } = useModalDismiss({
    open,
    onClose,
    disabled: pending,
  });

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={handleBackdropMouseDown}
    >
      <div className="w-full max-w-md ds-panel p-6 shadow-xl">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger-soft text-danger">
          <Trash2 size={20} />
        </div>

        <h2 className="mt-4 text-lg font-semibold text-foreground">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{description}</p>

        {error ? (
          <div className="mt-4 rounded-xl border border-danger bg-danger-soft px-4 py-3 text-sm text-danger">
            {error}
          </div>
        ) : null}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button intent="secondary" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button intent="danger" onClick={onConfirm} disabled={pending} loading={pending}>
            {pending ? "Eliminando..." : "Eliminar definitivamente"}
          </Button>
        </div>
      </div>
    </div>
  );
}
