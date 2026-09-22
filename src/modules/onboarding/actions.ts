import { prisma } from "@/lib/prisma";

export async function createInitialCompany(
  userId: string,
  companyName: string
) {
  const slug = companyName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");

  const company = await prisma.company.create({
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

  return company;
}