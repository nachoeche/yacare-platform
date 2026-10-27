import { getInvitationPreview } from "@/modules/companies/invitations";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token") ?? "";
  const invitation = await getInvitationPreview(token);

  if (!invitation) {
    return Response.json({ error: "Invitación no encontrada." }, { status: 404 });
  }

  return Response.json(invitation);
}
