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

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  emailAndPassword: {
    enabled: true,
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
