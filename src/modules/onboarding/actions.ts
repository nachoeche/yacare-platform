import { prisma } from "@/lib/prisma";
import { assignSystemRoleToMembership, ensureSystemRolesForCompany } from "@/modules/rbac/service";
import { ensureTenantControlPlane } from "@/modules/tenancy/registry";

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function generateUniqueCompanySlug(companyName: string) {
  const baseSlug = normalizeSlug(companyName);

  let slug = baseSlug;
  let suffix = 2;

  while (
    await prisma.company.findUnique({
      where: { slug },
    })
  ) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  return slug;
}

export async function createInitialCompany(
  userId: string,
  companyName: string
) {
  const normalizedCompanyName = companyName.trim();
  const slug = await generateUniqueCompanySlug(normalizedCompanyName);

  return prisma.$transaction(async (tx) => {
    const existingMembership = await tx.companyUser.findFirst({
      where: {
        userId,
        status: "ACTIVE",
      },
      select: { id: true },
    });

    if (existingMembership) {
      throw new Error(
        "La cuenta ya pertenece a una empresa. Las nuevas membresías se crean mediante invitación."
      );
    }

    const company = await tx.company.create({
      data: {
        name: normalizedCompanyName,
        slug,
        users: {
          create: {
            userId,
            role: "OWNER",
            status: "ACTIVE",
            lastAccessedAt: new Date(),
          },
        },
      },
      include: { users: true },
    });

    await ensureTenantControlPlane(company.id, tx);
    await ensureSystemRolesForCompany(company.id, tx);
    await assignSystemRoleToMembership({
      companyUserId: company.users[0].id,
      companyId: company.id,
      role: "OWNER",
      db: tx,
    });

    await tx.user.update({
      where: { id: userId },
      data: { activeCompanyId: company.id },
    });

    return company;
  });
}
