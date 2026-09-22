import { headers } from "next/headers";

import { auth } from "@/lib/auth";
import { createInitialCompany } from "@/modules/onboarding/actions";

export async function POST(request: Request) {
  try {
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

    if (!body.companyName?.trim()) {
      return Response.json(
        { error: "Company name is required" },
        { status: 400 }
      );
    }

    const company = await createInitialCompany(
      session.user.id,
      body.companyName
    );

    return Response.json(company);
  } catch (error) {
    console.error("Error creating initial company:", error);

    return Response.json(
      { error: "Could not create company" },
      { status: 500 }
    );
  }
}