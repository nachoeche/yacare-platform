"use client";

import { Trash2 } from "lucide-react";
import { Button } from "./button";
import { Dialog } from "./overlays";

type Props = {
  open: boolean;
  title: string;
  description: string;
  pending?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: () => void;
};

export function DeleteConfirmDialog({ open, title, description, pending = false, error = null, onClose, onConfirm }: Props) {
  return <Dialog open={open} title={title} onClose={onClose} pending={pending} variant="destructive" size="sm" dismissOnBackdrop={!pending}
    footer={<><Button intent="secondary" onClick={onClose} disabled={pending}>Cancelar</Button><Button intent="danger" onClick={onConfirm} disabled={pending} loading={pending}>{pending ? "Eliminando..." : "Eliminar definitivamente"}</Button></>}>
    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-danger-soft text-danger"><Trash2 size={20}/></div>
    <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
    {error && <div role="alert" className="mt-4 rounded-xl border border-danger bg-danger-soft px-4 py-3 text-sm text-danger">{error}</div>}
  </Dialog>;
}
