import { CrokyAssistant } from "@/components/croky/croky-assistant";
import { ThemeController } from "@/components/theme/theme-controller";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { getUserWorkspaceSnapshot } from "@/modules/companies/user-workspace-snapshot";
import { getTenantContext } from "@/modules/companies/tenant-context";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session, tenant } = await getTenantContext();
  // getTenantContext already requested this snapshot. React cache reuses
  // its result during the same render instead of querying Neon again.
  const currentUser = await getUserWorkspaceSnapshot(session.user.id);
  const requestedTheme = currentUser?.preference?.theme;
  const userTheme = requestedTheme === "light" || requestedTheme === "dark" ? requestedTheme : "system";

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
            companies={(currentUser?.companies ?? []).map((membership) => ({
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
