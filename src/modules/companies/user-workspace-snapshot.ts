import { cache } from "react";

import { prisma } from "@/lib/prisma";

// Reused by tenant resolution and DashboardLayout within the same HTTP render.
// IMPORTANT: never cache memberships or role-derived access across requests.
type WorkspaceMembership = {
  id: string;
  companyId: string;
  role: "OWNER" | "ADMIN" | "MEMBER";
  company: { id: string; name: string; slug: string };
};

type WorkspaceRow = {
  activeCompanyId: string | null;
  name: string;
  image: string | null;
  theme: string | null;
  companies: WorkspaceMembership[];
};

export const getUserWorkspaceSnapshot = cache(async (userId: string) => {
  // Fetch user, preference and *active* company memberships in one round trip.
  // This replaces Prisma's nested relation loading, which can require multiple
  // sequential queries against a remote PostgreSQL instance.
  // LATERAL aggregation preserves the previous role/creation-date ordering and
  // produces [] (not null) for users without active memberships.
  const rows = await prisma.$queryRaw<WorkspaceRow[]>`
    SELECT
      u."activeCompanyId" AS "activeCompanyId",
      u."name" AS "name",
      u."image" AS "image",
      pref."theme" AS "theme",
      COALESCE(memberships."items", '[]'::jsonb) AS "companies"
    FROM "user" AS u
    LEFT JOIN "UserPreference" AS pref ON pref."userId" = u."id"
    LEFT JOIN LATERAL (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', cu."id",
          'companyId', cu."companyId",
          'role', cu."role",
          'company', jsonb_build_object(
            'id', c."id",
            'name', c."name",
            'slug', c."slug"
          )
        ) ORDER BY cu."role" ASC, cu."createdAt" ASC
      ) AS "items"
      FROM "CompanyUser" AS cu
      JOIN "Company" AS c ON c."id" = cu."companyId"
      WHERE cu."userId" = u."id" AND cu."status" = 'ACTIVE'
    ) AS memberships ON TRUE
    WHERE u."id" = ${userId}
  `;

  const user = rows[0];
  if (!user) return null;

  return {
    activeCompanyId: user.activeCompanyId,
    name: user.name,
    image: user.image,
    preference: user.theme === null ? null : { theme: user.theme },
    companies: user.companies,
  };
});
