import { redirect } from "next/navigation";

import { LogoutButton } from "@/components/auth/logout-button";
import { getCurrentSession } from "@/lib/session";
import { getUserCompanies } from "@/modules/companies/queries";

export default async function DashboardPage() {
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
    <main>
      <h1>Yacaré</h1>

      <p>Usuario: {session.user.name}</p>

      <p>Empresa: {activeCompany.company.name}</p>

      <p>Rol: {activeCompany.role}</p>

      <LogoutButton />
    </main>
  );
}