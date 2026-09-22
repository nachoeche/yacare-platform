import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { createInitialCompany } from "@/modules/onboarding/actions";

export async function POST(request: Request) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = await request.json();

  const company = await createInitialCompany(
    session.user.id,
    body.companyName
  );

  return Response.json(company);
}