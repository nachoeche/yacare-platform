import { prisma } from "@/lib/prisma";
import { DEFAULT_OPERATION_COLUMNS, normalizeOperationColumns } from "./columns";

export async function getOperationTableColumns(userId: string) {
  const preference = await prisma.userPreference.findUnique({
    where: { userId }, select: { operationsTableColumns: true },
  });
  try {
    return preference?.operationsTableColumns == null
      ? DEFAULT_OPERATION_COLUMNS
      : normalizeOperationColumns(preference.operationsTableColumns);
  } catch {
    return DEFAULT_OPERATION_COLUMNS;
  }
}

export async function saveOperationTableColumns(userId: string, input: unknown) {
  const columns = normalizeOperationColumns(input);
  await prisma.userPreference.upsert({
    where: { userId },
    create: { userId, operationsTableColumns: columns },
    update: { operationsTableColumns: columns },
  });
  return columns;
}
