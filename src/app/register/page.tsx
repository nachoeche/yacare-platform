"use client";

import { FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Building2,
  Eye,
  EyeOff,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteCompanyName, setInviteCompanyName] = useState<string | null>(null);
  const [inviteLoading, setInviteLoading] = useState(true);

  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("invite");

    if (!token) {
      setInviteLoading(false);
      return;
    }

    setInviteToken(token);

    fetch(`/api/company/invitations/preview?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok || !data.valid) {
          throw new Error(data.error || "La invitación no está disponible.");
        }

        setInviteCompanyName(data.company.name);
        setEmail(data.email);
      })
      .catch((error) => {
        setError(error instanceof Error ? error.message : "No se pudo validar la invitación.");
      })
      .finally(() => setInviteLoading(false));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const result = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message ??
            "No se pudo crear la cuenta."
        );

        return;
      }

      if (inviteToken) {
        const invitationResponse = await fetch("/api/company/invitations/accept", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: inviteToken }),
        });

        const invitationData = await invitationResponse.json();

        if (!invitationResponse.ok) {
          setError(
            invitationData.error ??
              "La cuenta fue creada, pero no se pudo aceptar la invitación."
          );
          return;
        }
      } else {
        const response = await fetch("/api/onboarding/company", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            companyName: companyName.trim(),
          }),
        });

        if (!response.ok) {
          const data = await response.json();

          setError(
            data.error ??
              "La cuenta fue creada, pero no se pudo crear la empresa."
          );

          return;
        }
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f7f5] p-3 sm:p-4">
      <div className="grid w-full max-w-7xl overflow-hidden rounded-3xl bg-white shadow-xl lg:h-[calc(100dvh-2rem)] lg:max-h-[900px] lg:grid-cols-2">

        {/* Panel izquierdo */}
        <section
          className="relative hidden overflow-hidden bg-cover bg-center lg:flex lg:h-full lg:flex-col lg:justify-between"
          style={{
            backgroundImage: "url('/images/login-yacare.jpg')",
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/10 via-emerald-950/40 to-emerald-950/95" />

          <div className="relative z-10 p-8 xl:p-10">
            <div className="mb-10 xl:mb-14">
              <Image
                src="/images/yacare-logo.png"
                alt="Yacaré"
                width={220}
                height={80}
                priority
                className="h-auto w-36 xl:w-40"
              />
            </div>

            <div className="max-w-lg">
              <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight text-white xl:text-6xl">
                Empezá a ordenar,
                <span className="mt-2 block text-emerald-400">
                  empezá a crecer.
                </span>
              </h1>

              <p className="mt-5 max-w-md text-base leading-7 text-white/70 xl:text-lg">
                Creá tu espacio de trabajo y empezá a centralizar la
                operación de tu negocio.
              </p>
            </div>
          </div>

          <div className="relative z-10 p-8 xl:p-10">
            <p className="max-w-sm text-sm leading-6 text-emerald-50/60">
              Stock, ventas, costos, clientes y operaciones en un solo lugar.
            </p>

            <p className="pt-5 text-xs tracking-wide text-emerald-50/40">
              Tu negocio, en equilibrio.
            </p>
          </div>
        </section>

        {/* Panel derecho */}
        <section className="flex h-full items-center justify-center overflow-y-auto px-6 py-8 sm:px-10 lg:px-12">
          <div className="w-full max-w-[420px]">
            <Link
              href="/"
              className="mb-8 inline-flex text-xl font-semibold tracking-tight text-[#063b30] lg:hidden"
            >
              Yacaré
            </Link>

            <div className="mb-8">
              <h2 className="text-3xl font-semibold tracking-tight text-neutral-900">
                {inviteToken ? "Creá tu cuenta" : "Creá tu cuenta"}
              </h2>

              <p className="mt-2 text-neutral-500">
                {inviteToken
                  ? inviteLoading
                    ? "Validando invitación..."
                    : inviteCompanyName
                      ? `Te vas a unir a ${inviteCompanyName}`
                      : "Completá tus datos para aceptar la invitación"
                  : "Configurá tu empresa para comenzar"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Nombre */}
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium text-neutral-700"
                >
                  Nombre
                </label>

                <div className="relative">
                  <UserRound
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                  />

                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Tu nombre"
                    autoComplete="name"
                    required
                    className="h-12 w-full rounded-xl border border-neutral-300 bg-white pl-11 pr-4 text-neutral-900 outline-none transition placeholder:text-slate-500 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
              </div>

              {!inviteToken ? (
              <div>
                <label
                  htmlFor="companyName"
                  className="mb-2 block text-sm font-medium text-neutral-700"
                >
                  Empresa
                </label>

                <div className="relative">
                  <Building2
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                  />

                  <input
                    id="companyName"
                    type="text"
                    value={companyName}
                    onChange={(event) =>
                      setCompanyName(event.target.value)
                    }
                    placeholder="Nombre de tu empresa"
                    autoComplete="organization"
                    required
                    className="h-12 w-full rounded-xl border border-neutral-300 bg-white pl-11 pr-4 text-neutral-900 outline-none transition placeholder:text-slate-500 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
              </div>

              ) : null}

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-neutral-700"
                >
                  Email
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                  />

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="tu@email.com"
                    autoComplete="email"
                    required
                    readOnly={Boolean(inviteToken)}
                    className="h-12 w-full rounded-xl border border-neutral-300 bg-white pl-11 pr-4 text-neutral-900 outline-none transition placeholder:text-slate-500 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-neutral-700"
                >
                  Contraseña
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    placeholder="Mínimo 8 caracteres"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="h-12 w-full rounded-xl border border-neutral-300 bg-white pl-11 pr-12 text-neutral-900 outline-none transition placeholder:text-slate-500 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((current) => !current)
                    }
                    aria-label={
                      showPassword
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-700"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                <p className="mt-2 text-xs text-neutral-400">
                  Usá al menos 8 caracteres.
                </p>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || inviteLoading || Boolean(inviteToken && !inviteCompanyName)}
                className="h-12 w-full rounded-xl bg-emerald-800 font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-900 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-emerald-700/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {loading ? "Creando cuenta..." : "Crear cuenta"}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-neutral-500">
              ¿Ya tenés una cuenta?{" "}
              <Link
                href={
                  inviteToken
                    ? `/login?next=${encodeURIComponent(`/invite/${inviteToken}`)}`
                    : "/login"
                }
                className="font-semibold text-emerald-700 transition hover:text-emerald-900 hover:underline"
              >
                Iniciar sesión
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}