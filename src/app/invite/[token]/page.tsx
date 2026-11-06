import Link from "next/link";
import { Building2, Mail, ShieldCheck } from "lucide-react";

import { getCurrentSession } from "@/lib/session";
import { getInvitationPreview } from "@/modules/companies/invitations";
import { InviteAcceptClient } from "@/components/companies/invite-accept-client";

export default async function InvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invitation = await getInvitationPreview(token);
  const session = await getCurrentSession();

  if (!invitation || !invitation.valid) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f4f7f5] p-4">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl">
          <h1 className="text-2xl font-semibold text-slate-900">Invitación no disponible</h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            El enlace puede haber vencido, haber sido revocado o ya haber sido utilizado.
          </p>
          <Link href="/login" className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 text-sm font-semibold text-white">
            Ir al login
          </Link>
        </div>
      </main>
    );
  }

  const sessionEmail = session?.user.email?.trim().toLowerCase();
  const invitationEmail = invitation.email.trim().toLowerCase();
  const emailMatches = sessionEmail === invitationEmail;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f7f5] p-4">
      <div className="w-full max-w-xl rounded-3xl bg-white p-7 shadow-xl sm:p-9">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <Building2 size={24} />
        </div>

        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-950">
          Te invitaron a {invitation.company.name}
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Esta invitación vincula tu cuenta de Yacaré con la empresa. No vas a crear un usuario duplicado si ya tenés una cuenta.
        </p>

        <div className="mt-6 space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <Mail size={17} className="text-slate-400" />
            <span>{invitation.email}</span>
          </div>
          <div className="flex items-center gap-3 text-sm text-slate-700">
            <ShieldCheck size={17} className="text-slate-400" />
            <span>Rol inicial: {invitation.role === "ADMIN" ? "Administrador" : "Miembro"}</span>
          </div>
        </div>

        <div className="mt-6">
          {session?.user ? (
            emailMatches ? (
              <InviteAcceptClient token={token} />
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  Estás conectado como {session.user.email}, pero esta invitación pertenece a {invitation.email}.
                </div>
                <Link href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`} className="flex h-11 w-full items-center justify-center rounded-xl border border-neutral-300 text-sm font-semibold text-slate-700">
                  Ingresar con otra cuenta
                </Link>
              </div>
            )
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Link href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`} className="flex h-11 items-center justify-center rounded-xl border border-neutral-300 text-sm font-semibold text-slate-700">
                Ya tengo cuenta
              </Link>
              <Link href={`/register?invite=${encodeURIComponent(token)}`} className="flex h-11 items-center justify-center rounded-xl bg-emerald-700 text-sm font-semibold text-white">
                Crear mi cuenta
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
