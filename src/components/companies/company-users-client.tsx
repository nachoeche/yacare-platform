"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Check,
  Copy,
  Mail,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";

import { useModalDismiss } from "@/components/ui/use-modal-dismiss";

type Member = {
  id: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  status: "ACTIVE" | "INVITED" | "INACTIVE";
  user: {
    id: string;
    name: string;
    email: string;
    sessions: { updatedAt: string }[];
  };
};

type Invitation = {
  id: string;
  email: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  expiresAt: string;
  createdAt: string;
  invitedBy: {
    id: string;
    name: string;
    email: string;
  };
};

type EmailDeliveryReason = "EMAIL_NOT_CONFIGURED" | "PROVIDER_ERROR" | null;

function invitationDeliveryMessage(emailSent: boolean, reason: EmailDeliveryReason, sentMessage: string) {
  if (emailSent) return { type: "success" as const, text: sentMessage };
  if (reason === "EMAIL_NOT_CONFIGURED") {
    return { type: "error" as const, text: "La invitación se creó, pero el correo no está configurado. Podés copiar el enlace." };
  }
  return { type: "error" as const, text: "La invitación se creó, pero Resend no pudo enviar el correo. Verificá que el destinatario esté autorizado para las pruebas o copiá el enlace." };
}

export function CompanyUsersClient({
  companyName,
  currentUserId,
  canInvite,
  canManage,
  members,
  invitations,
}: {
  companyName: string;
  currentUserId: string;
  canInvite: boolean;
  canManage: boolean;
  members: Member[];
  invitations: Invitation[];
}) {
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"ADMIN" | "MEMBER">("MEMBER");
  const [pending, setPending] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [latestLink, setLatestLink] = useState<string | null>(null);

  useModalDismiss({
    open: inviteOpen,
    onClose: () => setInviteOpen(false),
    disabled: pending,
  });

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    setLatestLink(null);

    try {
      const response = await fetch("/api/company/invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), role }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo crear la invitación.");
      }

      setLatestLink(data.invitationUrl ?? null);
      setMessage(invitationDeliveryMessage(
        data.emailSent === true,
        data.emailReason ?? null,
        `Invitación enviada a ${email.trim()}.`,
      ));
      setEmail("");
      setInviteOpen(false);
      router.refresh();
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Ocurrió un error inesperado.",
      });
    } finally {
      setPending(false);
    }
  }

  async function updateMember(memberId: string, status: "ACTIVE" | "INACTIVE") {
    setActionId(memberId);
    setMessage(null);

    try {
      const response = await fetch(`/api/company/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo actualizar el usuario.");
      }

      setMessage({
        type: "success",
        text: status === "ACTIVE" ? "Usuario reactivado." : "Usuario desactivado.",
      });
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Ocurrió un error inesperado." });
    } finally {
      setActionId(null);
    }
  }

  async function resendInvitation(id: string) {
    setActionId(id);
    setMessage(null);
    setLatestLink(null);

    try {
      const response = await fetch(`/api/company/invitations/${id}/resend`, { method: "POST" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo reenviar la invitación.");
      }

      setLatestLink(data.invitationUrl ?? null);
      setMessage(invitationDeliveryMessage(
        data.emailSent === true,
        data.emailReason ?? null,
        "Invitación reenviada correctamente.",
      ));
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Ocurrió un error inesperado." });
    } finally {
      setActionId(null);
    }
  }

  async function revokeInvitation(id: string) {
    setActionId(id);
    setMessage(null);

    try {
      const response = await fetch(`/api/company/invitations/${id}`, { method: "DELETE" });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "No se pudo revocar la invitación.");
      }

      setMessage({ type: "success", text: "Invitación revocada." });
      router.refresh();
    } catch (error) {
      setMessage({ type: "error", text: error instanceof Error ? error.message : "Ocurrió un error inesperado." });
    } finally {
      setActionId(null);
    }
  }

  async function copyLatestLink() {
    if (!latestLink) return;
    await navigator.clipboard.writeText(latestLink);
    setMessage({ type: "success", text: "Enlace de invitación copiado." });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-emerald-700">Configuración</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-950">Usuarios</h1>
          <p className="mt-2 text-sm text-slate-500">Administrá quién puede acceder a {companyName}. Los permisos granulares se incorporarán en el próximo bloque de RBAC.</p>
        </div>

        {canInvite ? (
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            <UserPlus size={18} />
            Invitar usuario
          </button>
        ) : null}
      </div>

      {message ? (
        <div className={`rounded-xl px-4 py-3 text-sm ${message.type === "success" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{message.text}</span>
            {latestLink ? (
              <button type="button" onClick={copyLatestLink} className="inline-flex items-center gap-2 font-semibold underline underline-offset-2">
                <Copy size={15} /> Copiar enlace
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Miembros</h2>
          <p className="mt-1 text-xs text-slate-500">{members.length} usuario{members.length === 1 ? "" : "s"} asociado{members.length === 1 ? "" : "s"}.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="bg-neutral-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-5 py-3">Usuario</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Último acceso</th>
                <th className="px-5 py-3 text-right">Acción</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => {
                const isSelf = member.user.id === currentUserId;
                const lastAccess = member.user.sessions[0]?.updatedAt;

                return (
                  <tr key={member.id} className="border-t border-neutral-100 text-sm">
                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-900">{member.user.name}{isSelf ? " (vos)" : ""}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{member.user.email}</p>
                    </td>
                    <td className="px-4 py-4"><RoleBadge role={member.role} /></td>
                    <td className="px-4 py-4"><StatusBadge status={member.status} /></td>
                    <td className="px-4 py-4 text-slate-500">{formatDate(lastAccess)}</td>
                    <td className="px-5 py-4 text-right">
                      {canManage && !isSelf ? (
                        member.status === "ACTIVE" ? (
                          <button type="button" disabled={actionId === member.id} onClick={() => updateMember(member.id, "INACTIVE")} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                            <Ban size={15} /> Desactivar
                          </button>
                        ) : (
                          <button type="button" disabled={actionId === member.id} onClick={() => updateMember(member.id, "ACTIVE")} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
                            <RotateCcw size={15} /> Reactivar
                          </button>
                        )
                      ) : <span className="text-xs text-slate-400">Sesión actual</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm">
        <div className="border-b border-neutral-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Invitaciones pendientes</h2>
          <p className="mt-1 text-xs text-slate-500">Los enlaces expiran y son de un solo uso.</p>
        </div>

        {invitations.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">No hay invitaciones pendientes.</div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {invitations.map((invitation) => (
              <div key={invitation.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Mail size={16} className="text-slate-400" />
                    <p className="font-medium text-slate-900">{invitation.email}</p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{invitation.role === "ADMIN" ? "Administrador" : "Miembro"} · vence {formatDate(invitation.expiresAt)}</p>
                </div>
                <div className="flex gap-2">
                  <button type="button" disabled={!canInvite || actionId === invitation.id} onClick={() => resendInvitation(invitation.id)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-neutral-200 px-3 text-xs font-semibold text-slate-700 hover:bg-neutral-50 disabled:opacity-50">
                    <RefreshCw size={14} /> Reenviar
                  </button>
                  <button type="button" disabled={!canInvite || actionId === invitation.id} onClick={() => revokeInvitation(invitation.id)} className="inline-flex h-9 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50">
                    <X size={14} /> Revocar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {inviteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" onMouseDown={() => !pending && setInviteOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-slate-950">Invitar usuario</h2>
                <p className="mt-1 text-xs text-slate-500">La empresa se determina en servidor y no puede cambiarse desde la invitación.</p>
              </div>
              <button type="button" disabled={pending} onClick={() => setInviteOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-neutral-100"><X size={18} /></button>
            </div>

            <form onSubmit={invite} className="space-y-5 p-6">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Email</span>
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required placeholder="usuario@empresa.com" className="h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Rol inicial</span>
                <select value={role} onChange={(event) => setRole(event.target.value === "ADMIN" ? "ADMIN" : "MEMBER")} className="h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100">
                  <option value="MEMBER">Miembro</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                <p className="mt-2 text-xs text-slate-400">Los permisos granulares se configurarán con RBAC en el próximo bloque.</p>
              </label>

              <div className="flex justify-end gap-3 border-t border-neutral-200 pt-4">
                <button type="button" disabled={pending} onClick={() => setInviteOpen(false)} className="h-10 rounded-xl border border-neutral-300 px-4 text-sm font-medium text-slate-700">Cancelar</button>
                <button type="submit" disabled={pending} className="inline-flex h-10 items-center gap-2 rounded-xl bg-emerald-700 px-4 text-sm font-semibold text-white disabled:opacity-50">
                  {pending ? <RefreshCw size={16} className="animate-spin" /> : <UserPlus size={16} />}
                  {pending ? "Invitando..." : "Enviar invitación"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function RoleBadge({ role }: { role: Member["role"] }) {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-700"><ShieldCheck size={13} />{role === "OWNER" ? "Owner" : role === "ADMIN" ? "Admin" : "Miembro"}</span>;
}

function StatusBadge({ status }: { status: Member["status"] }) {
  const active = status === "ACTIVE";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${active ? "bg-emerald-50 text-emerald-700" : "bg-neutral-100 text-slate-500"}`}>{active ? <Check size={13} /> : null}{active ? "Activo" : "Inactivo"}</span>;
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
