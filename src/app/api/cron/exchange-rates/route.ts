import { timingSafeEqual } from "node:crypto";
import { runScheduledRates } from "@/modules/exchange-rate-providers/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function assertCronAuthorization(request: Request): boolean {
  const secret = process.env.EXCHANGE_RATE_CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 32 || !authorization.startsWith("Bearer ")) return false;
  const received = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(secret);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function POST(request: Request) {
  if (!assertCronAuthorization(request)) return Response.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const summary = await runScheduledRates();
    return Response.json({ summary }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Error de sincronización programada." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
