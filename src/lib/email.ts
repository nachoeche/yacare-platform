type InvitationEmailInput = {
  to: string;
  inviterName: string;
  companyName: string;
  invitationUrl: string;
  expiresAt: Date;
};

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export async function sendInvitationEmail(input: InvitationEmailInput) {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.YACARE_EMAIL_FROM?.trim();

  if (!apiKey || !from) {
    return { sent: false as const, reason: "EMAIL_NOT_CONFIGURED" as const };
  }

  const companyName = escapeHtml(input.companyName);
  const inviterName = escapeHtml(input.inviterName);
  const invitationUrl = escapeHtml(input.invitationUrl);
  const expiresAt = new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(input.expiresAt);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: `Invitación a ${input.companyName} en Yacaré`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0f172a">
            <h1 style="color:#063b30">Te invitaron a Yacaré</h1>
            <p><strong>${inviterName}</strong> te invitó a formar parte de <strong>${companyName}</strong>.</p>
            <p style="margin:28px 0">
              <a href="${invitationUrl}" style="background:#047857;color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;display:inline-block">Aceptar invitación</a>
            </p>
            <p style="color:#64748b;font-size:13px">La invitación vence el ${escapeHtml(expiresAt)} y solo puede utilizarse una vez.</p>
            <p style="color:#94a3b8;font-size:12px">Si no esperabas esta invitación, podés ignorar este correo.</p>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      // Avoid logging response bodies: providers may include personal information.
      console.error("[email] Resend rejected invitation", { status: response.status });
      return { sent: false as const, reason: "PROVIDER_ERROR" as const };
    }

    return { sent: true as const };
  } catch {
    // Do not expose network error details or invitation tokens to the browser/logs.
    console.error("[email] Resend invitation request failed");
    return { sent: false as const, reason: "PROVIDER_ERROR" as const };
  }
}
