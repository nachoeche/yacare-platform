import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { getUserCompanies } from "@/modules/companies/queries";
import { getTenantContext } from "@/modules/companies/tenant-context";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session, tenant } = await getTenantContext();
  const companies = await getUserCompanies(session.user.id);

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f5f8f6]">
      <Sidebar permissions={tenant.permissions} enabledModules={tenant.enabledModules} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userName={session.user.name}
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
  );
}
