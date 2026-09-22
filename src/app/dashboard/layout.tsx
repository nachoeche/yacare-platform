import { redirect } from "next/navigation";

import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { getCurrentSession } from "@/lib/session";
import { getUserCompanies } from "@/modules/companies/queries";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/login");
  }

  const companies = await getUserCompanies(session.user.id);

  if (companies.length === 0) {
    redirect("/register");
  }

  const activeCompany = companies[0];

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f5f8f6]">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userName={session.user.name}
          companyName={activeCompany.company.name}
        />

        <main className="min-h-0 flex-1 overflow-y-auto p-5 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}