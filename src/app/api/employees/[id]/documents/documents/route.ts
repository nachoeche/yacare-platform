export async function POST() {
  return Response.json(
    { error: "La carga por URL fue deshabilitada. Usá el almacenamiento privado de documentos." },
    { status: 410 },
  );
}
