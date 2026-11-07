"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { KeyRound, RotateCcw, ShieldX } from "lucide-react";

type Props = {
  provider: string;
  hasCredentialReference: boolean;
  canManage: boolean;
  onChanged: () => Promise<void>;
  onDirtyChange?: (dirty: boolean) => void;
  onPendingChange?: (pending: boolean) => void;
};

export function SecretControls({ provider, hasCredentialReference, canManage, onChanged, onDirtyChange, onPendingChange }: Props) {
  const [draft, setDraft] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Never rehydrate the sensitive value after leaving this panel.
  useEffect(() => {
    return () => { if (inputRef.current) inputRef.current.value = ""; };
  }, []);

  if (!canManage) return null;

  const updateDraft = (value: string) => {
    setDraft(value);
    onDirtyChange?.(value.length > 0);
    setError("");
    setSuccess("");
  };

  const commit = (revoke: boolean) => {
    if (!revoke && !draft.trim()) { setError("Ingresá una credencial antes de guardar."); return; }
    const value = draft;
    // Clear the visible input immediately; the request has its own transient value.
    setDraft("");
    if (inputRef.current) inputRef.current.value = "";
    onDirtyChange?.(false);
    setError("");
    setSuccess("");
    onPendingChange?.(true);
    startTransition(async () => {
      try {
        const response = await fetch("/api/integrations/secrets", {
          method: revoke ? "DELETE" : "PUT",
          credentials: "same-origin",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(revoke ? { provider } : { provider, value }),
        });
        if (!response.ok) throw new Error("No se pudo completar la operación.");
        setConfirmRevoke(false);
        setSuccess(revoke ? "Credencial revocada." : hasCredentialReference ? "Credencial rotada." : "Credencial guardada.");
        try { await onChanged(); }
        catch { setError("La operación se realizó, pero no se pudo actualizar el estado. Recargá la página."); }
      } catch {
        // A failed request never restores a credential to the DOM or React state.
        setError("No se pudo completar la operación. Revisá permisos y configuración del vault; ingresá nuevamente el valor si es necesario.");
      } finally { onPendingChange?.(false); }
    });
  };

  return <section aria-label={`Credenciales de ${provider}`} className="space-y-4">
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/25 p-3 text-sm text-foreground">
      <KeyRound className="h-4 w-4 text-emerald-600" />
      <span className="font-semibold">Credencial</span>
      <span className="text-xs text-muted-foreground">{hasCredentialReference ? "Configurada · valor no recuperable desde la interfaz" : "Sin configurar"}</span>
    </div>
    <p className="text-xs leading-relaxed text-muted-foreground">El valor se cifra fuera de PostgreSQL. Solo ingresalo para crear o reemplazar una credencial: una vez enviada no vuelve a mostrarse.</p>

    {!confirmRevoke ? <>
      <label className="block space-y-1 text-xs font-medium text-foreground">
        <span>{hasCredentialReference ? "Nueva credencial (rotación)" : "Nueva credencial"}</span>
        <textarea ref={inputRef} autoComplete="off" autoCapitalize="off" spellCheck={false} rows={3} disabled={pending} value={draft} onChange={(event) => updateDraft(event.target.value)} placeholder="Pegar token, clave o certificado" className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-emerald-500/40 disabled:opacity-60" />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={pending || !draft.trim()} onClick={() => commit(false)} className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"><RotateCcw className="h-3.5 w-3.5" />{pending ? "Procesando..." : hasCredentialReference ? "Rotar credencial" : "Guardar credencial"}</button>
        {hasCredentialReference && <button type="button" disabled={pending || draft.length > 0} onClick={() => { setConfirmRevoke(true); setError(""); setSuccess(""); }} className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/10 dark:text-red-300 disabled:opacity-50"><ShieldX className="h-3.5 w-3.5" />Revocar</button>}
      </div>
    </> : <div role="group" aria-label="Confirmar revocación de credencial" className="rounded-xl border border-red-500/40 bg-red-500/5 p-4">
      <h3 className="text-sm font-semibold text-red-600 dark:text-red-300">¿Revocar esta credencial?</h3>
      <p className="mt-2 text-xs leading-relaxed text-foreground">El conector ya no podrá utilizarla. Esta acción no se puede deshacer; para volver a conectarlo deberás cargar otra credencial.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => commit(true)} className="rounded-xl bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50">{pending ? "Revocando..." : "Revocar definitivamente"}</button>
        <button type="button" disabled={pending} onClick={() => setConfirmRevoke(false)} className="rounded-xl border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-50">Conservar credencial</button>
      </div>
    </div>}
    {error && <p role="alert" className="text-xs text-red-600 dark:text-red-300">{error}</p>}
    {success && <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300">{success}</p>}
  </section>;
}
