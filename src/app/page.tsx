import { redirect } from "next/navigation";

import { getCurrentSession } from "@/lib/session";
import { getUserCompanies } from "@/modules/companies/queries";

export default async function HomePage() {
  const session = await getCurrentSession();

  if (!session?.user) {
    redirect("/login");
  }

  const companies = await getUserCompanies(session.user.id);

  redirect(companies.length > 0 ? "/dashboard" : "/register");
}
