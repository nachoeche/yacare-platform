import { redirect } from "next/navigation";

import { CompanyUsersClient } from "@/components/companies/company-users-client";
import { getActiveCompany } from "@/modules/companies/get-active-company";
import { getCompanyInvitations, getCompanyMembers } from "@/modules/companies/queries";

export default async function CompanyUsersPage() {
  const { session, company, membership } = await getActiveCompany();

  if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
    redirect("/dashboard");
  }

  const [members, invitations] = await Promise.all([
    getCompanyMembers(company.id),
    getCompanyInvitations(company.id),
  ]);

  return (
    <CompanyUsersClient
      companyName={company.name}
      currentUserId={session.user.id}
      members={members.map((member) => ({
        id: member.id,
        role: member.role,
        status: member.status,
        user: {
          id: member.user.id,
          name: member.user.name,
          email: member.user.email,
          sessions: member.user.sessions.map((item) => ({
            updatedAt: item.updatedAt.toISOString(),
          })),
        },
      }))}
      invitations={invitations.map((invitation) => ({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt.toISOString(),
        createdAt: invitation.createdAt.toISOString(),
        invitedBy: invitation.invitedBy,
      }))}
    />
  );
}
