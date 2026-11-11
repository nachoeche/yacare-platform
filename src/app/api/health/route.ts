import { NextResponse } from "next/server";

// Application process availability only: no DB reads, no private diagnostics.
// A 200 here does not mean that Neon, auth, or tenant operations are healthy.
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
