import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { AuditAction } from "@/modules/audit/events";

type DbClient = Prisma.TransactionClient | typeof prisma;

type JsonPrimitive = string | number | boolean | null;
type SanitizedJson = JsonPrimitive | SanitizedJson[] | { [key: string]: SanitizedJson };

const SENSITIVE_KEY = /(password|passphrase|token|secret|authorization|cookie|api[-_]?key|access[-_]?key|refresh[-_]?token|session[-_]?token)/i;
const MAX_DEPTH = 6;
const MAX_ARRAY_ITEMS = 100;
const MAX_STRING_LENGTH = 4000;

function sanitizeAuditValue(value: unknown, depth = 0): SanitizedJson {
  if (value === null || value === undefined) return null;
  if (depth >= MAX_DEPTH) return "[TRUNCATED]";

  if (typeof value === "string") {
    return value.length > MAX_STRING_LENGTH
      ? `${value.slice(0, MAX_STRING_LENGTH)}…[TRUNCATED]`
      : value;
  }

  if (typeof value === "number" || typeof value === "boolean") return value;
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Date) return value.toISOString();

  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_ARRAY_ITEMS)
      .map((item) => sanitizeAuditValue(item, depth + 1));
  }

  if (typeof value === "object") {
    const source = value as Record<string, unknown>;
    const result: Record<string, SanitizedJson> = {};

    for (const [key, entry] of Object.entries(source)) {
      result[key] = SENSITIVE_KEY.test(key)
        ? "[REDACTED]"
        : sanitizeAuditValue(entry, depth + 1);
    }

    return result;
  }

  return String(value);
}

export type AuditLogInput = {
  companyId?: string | null;
  userId?: string | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: unknown;
  db?: DbClient;
};

export async function recordAuditLog(input: AuditLogInput) {
  const db = input.db ?? prisma;

  return db.auditLog.create({
    data: {
      companyId: input.companyId ?? null,
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      ...(input.before !== undefined
        ? { before: sanitizeAuditValue(input.before) as Prisma.InputJsonValue }
        : {}),
      ...(input.after !== undefined
        ? { after: sanitizeAuditValue(input.after) as Prisma.InputJsonValue }
        : {}),
      ...(input.metadata !== undefined
        ? { metadata: sanitizeAuditValue(input.metadata) as Prisma.InputJsonValue }
        : {}),
    },
  });
}

export async function recordAuditLogSafe(input: AuditLogInput) {
  try {
    return await recordAuditLog(input);
  } catch (error) {
    console.error("AUDIT_LOG_WRITE_FAILED", {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      companyId: input.companyId ?? null,
      userId: input.userId ?? null,
      error: error instanceof Error ? error.message : "Unknown audit log error",
    });
    return null;
  }
}

export async function listAuditLogs(input: {
  companyId: string;
  action?: AuditAction;
  entityType?: string;
  userId?: string;
  take?: number;
  cursorId?: string;
}) {
  const take = Math.min(Math.max(input.take ?? 50, 1), 200);

  return prisma.auditLog.findMany({
    where: {
      companyId: input.companyId,
      ...(input.action ? { action: input.action } : {}),
      ...(input.entityType ? { entityType: input.entityType } : {}),
      ...(input.userId ? { userId: input.userId } : {}),
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
    ...(input.cursorId
      ? {
          cursor: { id: input.cursorId },
          skip: 1,
        }
      : {}),
  });
}
