import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";

import { prisma } from "./prisma";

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
});
