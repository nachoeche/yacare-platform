import { CrokyAssistant } from "@/components/croky/croky-assistant";
import { ThemeController } from "@/components/theme/theme-controller";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { prisma } from "@/lib/prisma";
import { getUserCompanies } from "@/modules/companies/queries";
import { getTenantContext } from "@/modules/companies/tenant-context";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session, tenant } = await getTenantContext();
  const [companies, currentUser, userPreference] = await Promise.all([
    getUserCompanies(session.user.id),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { name: true, image: true } }),
    prisma.userPreference.findUnique({ where: { userId: session.user.id }, select: { theme: true } }),
  ]);
  const userTheme = ["system", "light", "dark"].includes(userPreference?.theme ?? "") ? userPreference!.theme : "system";

  return (
    <>
      <ThemeController initialTheme={userTheme} />
      <CrokyAssistant />
      <div className="flex h-dvh overflow-hidden bg-background">
        <Sidebar permissions={tenant.permissions} enabledModules={tenant.enabledModules} />

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar
            userName={currentUser?.name ?? session.user.name}
            userHasAvatar={Boolean(currentUser?.image?.startsWith("private-avatar:"))}
            companyName={tenant.company.name}
            activeCompanyId={tenant.companyId}
            role={tenant.role}
            permissions={tenant.permissions}
            enabledModules={tenant.enabledModules}
            companies={companies.map((membership) => ({
              id: membership.company.id,
              name: membership.company.name,
            }))}
          />

          <main className="min-h-0 flex-1 overflow-y-auto p-5 md:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
