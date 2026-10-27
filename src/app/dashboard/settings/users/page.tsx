import { CompanyUsersClient } from "@/components/companies/company-users-client";
import { requirePermission } from "@/modules/rbac/authorization";
import { PERMISSIONS } from "@/modules/rbac/permissions";
import { getCompanyInvitations, getCompanyMembers } from "@/modules/companies/queries";

export default async function CompanyUsersPage() {
  const { session, tenant } = await requirePermission(PERMISSIONS.USERS_READ);
  const company = tenant.company;

  const [members, invitations] = await Promise.all([
    getCompanyMembers(company.id),
    getCompanyInvitations(company.id),
  ]);

  return (
    <CompanyUsersClient
      companyName={company.name}
      canInvite={tenant.permissions.includes(PERMISSIONS.USERS_INVITE)}
      canManage={tenant.permissions.includes(PERMISSIONS.USERS_MANAGE)}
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
