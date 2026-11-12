import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "./prisma";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { recordAuditLogSafe } from "@/modules/audit/service";

function getTrustedOrigins() {
  const configuredOrigins = process.env.BETTER_AUTH_TRUSTED_ORIGINS
    ?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) ?? [];

  const baseUrl = process.env.BETTER_AUTH_URL?.trim();

  return Array.from(
    new Set([
      ...(baseUrl ? [baseUrl] : []),
      ...configuredOrigins,
    ])
  );
}

export const auth = betterAuth({
  appName: "Yacaré",
  baseURL: process.env.BETTER_AUTH_URL,
  trustedOrigins: getTrustedOrigins(),

  // Render routes public requests through Cloudflare. Its edge overwrites
  // CF-Connecting-IP, unlike X-Forwarded-For which can be appended to by proxies.
  // Scope trust to Render: local and other deployments retain Better Auth defaults.
  // This controls both the per-client rate-limit key and session IP auditing.
  ...(process.env.RENDER === "true"
    ? {
        advanced: {
          ipAddress: {
            ipAddressHeaders: ["cf-connecting-ip"],
          },
        },
      }
    : {}),

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
  },

  // Persistent counters are required for multiple instances / serverless.
  // /sign-in/email is a Better Auth path (without /api/auth prefix).
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },


  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { activeCompanyId: true },
          });

          await recordAuditLogSafe({
            companyId: user?.activeCompanyId ?? null,
            userId: session.userId,
            action: AUDIT_ACTIONS.LOGIN,
            entityType: "Session",
            entityId: session.id,
            metadata: {
              ipAddress: session.ipAddress ?? null,
              userAgent: session.userAgent ?? null,
            },
          });
        },
      },
    },
  },
});
