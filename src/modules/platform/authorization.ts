import { redirect } from "next/navigation";

import { controlDb } from "@/lib/control-db";
import { getCurrentSession } from "@/lib/session";

export class PlatformAuthorizationError extends Error {
  status = 403;

  constructor(message = "Acceso exclusivo para administradores de plataforma.") {
    super(message);
    this.name = "PlatformAuthorizationError";
  }
}

export async function getPlatformSession() {
  const session = await getCurrentSession();
  if (!session?.user) return null;

  const user = await controlDb.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      platformRole: true,
    },
  });

  if (!user || user.platformRole !== "PLATFORM_ADMIN") return null;

  return { session, user };
}

export async function requirePlatformAdmin() {
  const context = await getPlatformSession();
  if (!context) throw new PlatformAuthorizationError();
  return context;
}

export async function requirePlatformAdminPage() {
  const session = await getCurrentSession();
  if (!session?.user) redirect("/login");

  const user = await controlDb.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      platformRole: true,
    },
  });

  if (!user || user.platformRole !== "PLATFORM_ADMIN") redirect("/dashboard");
  return { session, user };
}
