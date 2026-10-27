import { TENANT_SECRET_PREFIX } from "@/modules/tenancy/constants";

export function resolveTenantDatabaseSecret(secretRef: string | null) {
  if (!secretRef) {
    throw new Error("El tenant dedicado no tiene secretRef configurado.");
  }

  if (!secretRef.startsWith(TENANT_SECRET_PREFIX)) {
    throw new Error(
      "Proveedor de secretos no soportado. Actualmente se admite únicamente env:<VARIABLE>."
    );
  }

  const envKey = secretRef.slice(TENANT_SECRET_PREFIX.length).trim();
  if (!envKey || !/^[A-Z0-9_]+$/.test(envKey)) {
    throw new Error("secretRef de tenant inválido.");
  }

  const value = process.env[envKey];
  if (!value) {
    throw new Error(`El secreto ${envKey} no está disponible en runtime.`);
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`El secreto ${envKey} no contiene una URL PostgreSQL válida.`);
  }

  if (!["postgresql:", "postgres:"].includes(parsed.protocol)) {
    throw new Error(`El secreto ${envKey} no apunta a PostgreSQL.`);
  }

  return value;
}
