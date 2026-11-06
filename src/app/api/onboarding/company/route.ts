export async function POST() {
  return Response.json(
    {
      error: "La creación pública de empresas está deshabilitada. La empresa debe ser provisionada por Yacaré y el acceso se realiza mediante invitación.",
      code: "COMPANY_PROVISIONING_REQUIRED",
    },
    { status: 403 }
  );
}
