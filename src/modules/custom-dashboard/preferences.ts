import { prisma } from "@/lib/prisma";
import { type DashboardAccess, sanitizeStoredLayout, validateRequestedLayout } from "./catalog";

export async function loadDashboardLayout(userId: string, companyId: string, access: DashboardAccess) {
  const saved = await prisma.dashboardLayoutPreference.findUnique({
    where: { userId_companyId: { userId, companyId } },
    select: { widgets: true },
  });
  return sanitizeStoredLayout(saved?.widgets, access);
}

export async function saveDashboardLayout(userId: string, companyId: string, raw: unknown, access: DashboardAccess) {
  const widgets = validateRequestedLayout(raw, access);
  await prisma.dashboardLayoutPreference.upsert({
    where: { userId_companyId: { userId, companyId } },
    create: { userId, companyId, widgets },
    update: { widgets },
  });
  return widgets;
}
