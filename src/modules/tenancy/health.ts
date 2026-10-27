import { controlDb } from "@/lib/control-db";
import type { TenantContext } from "@/modules/companies/tenant-context";
import { getTenantDb } from "@/modules/tenancy/tenant-db";

export async function checkTenantDbHealth(
  context: Pick<TenantContext, "companyId">
) {
  const checkedAt = new Date();

  try {
    const db = await getTenantDb(context);
    await db.$queryRawUnsafe("SELECT 1");

    await controlDb.tenantConnection.update({
      where: { companyId: context.companyId },
      data: {
        lastHealthCheckAt: checkedAt,
        lastHealthCheckOk: true,
      },
    });

    return { ok: true as const, checkedAt };
  } catch (error) {
    await controlDb.tenantConnection
      .update({
        where: { companyId: context.companyId },
        data: {
          lastHealthCheckAt: checkedAt,
          lastHealthCheckOk: false,
        },
      })
      .catch(() => undefined);

    return {
      ok: false as const,
      checkedAt,
      error: error instanceof Error ? error.message : "Tenant database unavailable",
    };
  }
}
