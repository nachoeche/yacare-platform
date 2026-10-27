import { prisma } from "@/lib/prisma";

/**
 * Control-plane database.
 *
 * Authentication, companies, memberships, RBAC, tenant registry,
 * subscriptions and other SaaS-wide configuration live here.
 *
 * Keep `prisma` exported from `lib/prisma` for backwards compatibility while
 * business modules are migrated gradually to `getTenantDb(...)`.
 */
export const controlDb = prisma;
