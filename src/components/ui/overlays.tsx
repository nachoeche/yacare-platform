"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { X, AlertTriangle } from "lucide-react";
import { Button } from "./button";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useAccessibleOverlay(open: boolean, close: () => void, locked: boolean, panelRef: RefObject<HTMLElement | null>) {
  const closeRef = useRef(close);
  closeRef.current = close;
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    const initial = panel?.querySelector<HTMLElement>('[autofocus], [data-autofocus]') ?? panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel;
    initial?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!locked) { event.preventDefault(); event.stopPropagation(); closeRef.current(); }
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const elements = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.getClientRects().length > 0);
      if (!elements.length) { event.preventDefault(); panelRef.current.focus(); return; }
      const first = elements[0], last = elements[elements.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panelRef.current.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !panelRef.current.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", handleKey, true);
    return () => { document.removeEventListener("keydown", handleKey, true); document.body.style.overflow = previousOverflow; previouslyFocused?.focus(); };
  }, [open, locked, panelRef]);
}

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode | ((requestClose: () => void) => ReactNode);
  pending?: boolean;
  dirty?: boolean;
  variant?: "default" | "destructive";
  size?: "sm" | "md" | "lg" | "xl";
  dismissOnBackdrop?: boolean;
};

export function Dialog({ open, onClose, title, description, children, footer, pending = false, dirty = false, variant = "default", size = "md", dismissOnBackdrop = true }: DialogProps) {
  const titleId = useId(), descriptionId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  function close() {
    if (pending) return;
    if (confirmDiscard) { setConfirmDiscard(false); return; }
    if (dirty) { setConfirmDiscard(true); return; }
    onClose();
  }
  useAccessibleOverlay(open, close, pending, panelRef);
  useEffect(() => { if (!open) setConfirmDiscard(false); }, [open]);
  useEffect(() => { if (confirmDiscard && open) panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus(); }, [confirmDiscard, open]);
  if (!open) return null;
  const widths = { sm: "max-w-md", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-5xl" };
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={e => { if (dismissOnBackdrop && e.target === e.currentTarget) close(); }}>
    <section ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} className={`ds-panel flex max-h-[92vh] w-full flex-col overflow-hidden shadow-2xl outline-none ${widths[size]}`}>
      {confirmDiscard ? <>
        <div className="flex items-center gap-2 px-6 pt-6 text-warning"><AlertTriangle size={20}/><h2 id={titleId} className="text-lg font-semibold">¿Descartar cambios?</h2></div>
        <p className="mt-3 px-6 text-sm text-muted">Tenés cambios sin guardar. Si salís, se perderán.</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-border px-6 py-4"><Button intent="secondary" data-autofocus onClick={() => setConfirmDiscard(false)}>Seguir editando</Button><Button intent="danger" onClick={() => { setConfirmDiscard(false); onClose(); }}>Descartar cambios</Button></div>
      </> : <>
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div><h2 id={titleId} className="text-lg font-semibold text-foreground">{title}</h2>{description && <p id={descriptionId} className="mt-1 text-sm text-muted">{description}</p>}</div>
          <Button intent="ghost" size="sm" aria-label="Cerrar diálogo" onClick={close} disabled={pending}><X size={18}/></Button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border px-6 py-4">{typeof footer === "function" ? footer(close) : footer}</footer>}
      </>}
    </section>
  </div>;
}

export function Drawer({open,onClose,title,children,pending=false,dirty=false}:{open:boolean;onClose:()=>void;title:string;children:ReactNode;pending?:boolean;dirty?:boolean}) {
  const titleId = useId();
  const panelRef = useRef<HTMLElement>(null);
  const [confirmDiscard,setConfirmDiscard] = useState(false);
  function close(){if(pending)return;if(confirmDiscard){setConfirmDiscard(false);return;}if(dirty){setConfirmDiscard(true);return;}onClose();}
  useAccessibleOverlay(open,close,pending,panelRef);
  useEffect(()=>{if(!open)setConfirmDiscard(false);},[open]);
  if(!open)return null;
  return <div className="fixed inset-0 z-50 bg-black/50" onMouseDown={e=>{if(e.target===e.currentTarget)close();}}><aside ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId} className="ml-auto flex h-full w-full max-w-md flex-col bg-surface p-5 shadow-2xl outline-none">
    {confirmDiscard ? <><h2 id={titleId} className="text-lg font-semibold">¿Descartar cambios?</h2><p className="mt-3 px-6 text-sm text-muted">Tenés cambios sin guardar.</p><div className="mt-6 flex gap-2"><Button intent="secondary" onClick={()=>setConfirmDiscard(false)}>Seguir editando</Button><Button intent="danger" onClick={()=>{setConfirmDiscard(false);onClose();}}>Descartar cambios</Button></div></> : <><header className="mb-5 flex justify-between gap-3"><h2 id={titleId} className="text-lg font-semibold">{title}</h2><Button size="sm" intent="ghost" aria-label="Cerrar panel" onClick={close} disabled={pending}><X size={18}/></Button></header><div className="min-h-0 flex-1 overflow-y-auto">{children}</div></>}
  </aside></div>;
}
