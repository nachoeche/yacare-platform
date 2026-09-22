import { prisma } from "@/lib/prisma";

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
  const slug = await generateUniqueCompanySlug(companyName);

  return prisma.company.create({
    data: {
      name: companyName,
      slug,
      users: {
        create: {
          userId,
          role: "OWNER",
          status: "ACTIVE",
        },
      },
    },
  });
}