import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/session";
import { getUserCompanies } from "@/modules/companies/queries";

export async function getActiveCompany() {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/login");
  }

  const companies = await getUserCompanies(session.user.id);

  if (companies.length === 0) {
    redirect("/register");
  }

  return {
    session,
    company: companies[0].company,
    membership: companies[0],
  };
}