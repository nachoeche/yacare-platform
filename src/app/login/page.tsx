"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  Check,
  Eye,
  EyeOff,
  ListChecks,
  LockKeyhole,
  Mail,
  Sprout,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const result = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
      });

      if (result.error) {
        setError(
          result.error.message ??
            "El email o la contraseña son incorrectos."
        );
        return;
      }

      const requestedNext = new URLSearchParams(window.location.search).get("next");
      const safeNext =
        requestedNext && requestedNext.startsWith("/") && !requestedNext.startsWith("//")
          ? requestedNext
          : "/dashboard";

      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-3 sm:p-4">
      <div className="grid w-full max-w-7xl overflow-hidden rounded-3xl bg-surface shadow-xl lg:h-[calc(100dvh-2rem)] lg:max-h-[900px] lg:grid-cols-2">

        {/* Panel izquierdo */}
        <section
          className="relative hidden overflow-hidden bg-cover bg-center lg:flex lg:h-full lg:flex-col lg:justify-between"
          style={{
            backgroundImage: "url('/images/login-yacare.jpg')",
          }}
        >
          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/10 via-emerald-950/40 to-emerald-950/95" />

          {/* Parte superior */}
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
                Tu negocio,
                <span className="mt-2 block text-emerald-400">
                  en equilibrio.
                </span>
              </h1>

              <p className="mt-5 max-w-md text-base leading-7 text-white/70 xl:text-lg">
                Centralizá tu operación y mantené bajo control stock,
                ventas, costos y recursos.
              </p>
            </div>
          </div>

          {/* Beneficios */}
          <div className="relative z-10 space-y-5 p-8 xl:p-10">
            <Feature
              icon={<ListChecks size={19} />}
              title="Organizá"
              text="Toda tu gestión en un solo lugar."
            />

            <Feature
              icon={<BarChart3 size={19} />}
              title="Controlá"
              text="Tomá decisiones con información real."
            />

            <Feature
              icon={<Sprout size={19} />}
              title="Hacé crecer"
              text="Más tiempo para enfocarte en tu negocio."
            />

            <p className="pt-5 text-xs tracking-wide text-emerald-50/50">
              Soluciones para negocios que van más lejos.
            </p>
          </div>
        </section>

        {/* Panel derecho */}
        <section className="flex h-full items-center justify-center overflow-y-auto px-6 py-8 sm:px-10 lg:px-12">
          <div className="w-full max-w-[420px]">
            <Link
              href="/"
              className="mb-8 inline-flex text-xl font-semibold tracking-tight text-foreground lg:hidden"
            >
              Yacaré
            </Link>

            {/* Header */}
            <div className="mb-8 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight text-foreground">
                  Bienvenido a Yacaré
                </h2>
                <p className="mt-2 text-muted">Ingresá para continuar</p>
              </div>
              <ThemeSwitcher variant="login" />
            </div>

            {/* Formulario */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Email
                </label>

                <div className="relative">
                  <Mail
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="tu@email.com"
                    autoComplete="email"
                    required
                    className="h-12 w-full rounded-xl border border-border bg-surface pl-11 pr-4 text-foreground outline-none transition placeholder:text-slate-500 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium text-foreground"
                >
                  Contraseña
                </label>

                <div className="relative">
                  <LockKeyhole
                    size={18}
                    className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
                  />

                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="h-12 w-full rounded-xl border border-border bg-surface pl-11 pr-12 text-foreground outline-none transition placeholder:text-slate-500 focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={
                      showPassword
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted transition hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* Opciones */}
              <div className="flex items-center justify-between gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(event) =>
                      setRememberMe(event.target.checked)
                    }
                    className="peer sr-only"
                  />

                  <span className="flex h-4 w-4 items-center justify-center rounded border border-border transition peer-checked:border-emerald-700 peer-checked:bg-emerald-700">
                    {rememberMe && (
                      <Check
                        size={12}
                        strokeWidth={3}
                        className="text-white"
                      />
                    )}
                  </span>

                  Recordarme
                </label>

                <button
                  type="button"
                  disabled
                  title="Disponible próximamente"
                  className="cursor-not-allowed text-sm font-medium text-emerald-700 opacity-60"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              {/* Error */}
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-danger bg-danger-soft px-4 py-3 text-sm text-danger"
                >
                  {error}
                </p>
              )}

              {/* Login */}
              <button
                type="submit"
                disabled={loading}
                className="h-12 w-full rounded-xl bg-emerald-800 font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-900 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-emerald-700/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                {loading ? "Ingresando..." : "Ingresar"}
              </button>
            </form>

            {/* Separador */}
            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-neutral-200" />

              <span className="whitespace-nowrap text-sm text-muted">
                o continuá con
              </span>

              <div className="h-px flex-1 bg-neutral-200" />
            </div>

            {/* Login social */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                title="Disponible próximamente"
                className="flex h-12 items-center justify-center gap-3 rounded-xl border border-border bg-surface font-medium text-foreground transition hover:-translate-y-0.5 hover:border-neutral-400 hover:bg-surface-subtle hover:shadow-sm"
              >
                <GoogleIcon />
                Google
              </button>

              <button
                type="button"
                title="Disponible próximamente"
                className="flex h-12 items-center justify-center gap-3 rounded-xl border border-border bg-surface font-medium text-foreground transition hover:-translate-y-0.5 hover:border-neutral-400 hover:bg-surface-subtle hover:shadow-sm"
              >
                <MicrosoftIcon />
                Microsoft
              </button>
            </div>

            {/* Register */}
            <p className="mt-7 text-center text-sm text-muted">
              ¿No tenés una cuenta?{" "}
              <Link
                href="/register"
                className="font-semibold text-emerald-700 transition hover:text-emerald-900 hover:underline"
              >
                Crear cuenta
              </Link>
            </p>


          </div>
        </section>
      </div>
    </main>
  );
}

function Feature({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-400/80 text-emerald-300 backdrop-blur-sm">
        {icon}
      </div>

      <div>
        <p className="font-medium text-white">{title}</p>

        <p className="mt-0.5 text-sm text-emerald-50/60">
          {text}
        </p>
      </div>
    </div>
  );
}


function GoogleIcon() {
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full text-sm font-bold text-[#4285F4]">
      G
    </span>
  );
}

function MicrosoftIcon() {
  return (
    <span className="grid h-4 w-4 grid-cols-2 grid-rows-2 gap-[1px]">
      <span className="bg-[#f25022]" />
      <span className="bg-[#7fba00]" />
      <span className="bg-[#00a4ef]" />
      <span className="bg-[#ffb900]" />
    </span>
  );
}