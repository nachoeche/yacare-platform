import { CompanySettingsClient } from "@/components/company-settings/company-settings-client";
import { prisma } from "@/lib/prisma";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { readCompanySettings } from "@/modules/company-settings/service";
export default async function CompanySettingsPage() {
  const { company, tenant } = await getActiveCompany("company.read");
  const [settings, base] = await Promise.all([readCompanySettings(company.id), prisma.currency.findFirst({ where: { companyId: company.id, isBase: true }, select: { code: true } })]);
  return <CompanySettingsClient initial={settings} canManage={tenant.permissions.includes("company.manage")} baseCurrency={base?.code ?? "ARS"}/>;
}
