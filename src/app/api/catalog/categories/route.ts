import { createCategory } from "@/modules/catalog/actions";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export async function POST(request: Request) {
  try {
    const { company } = await getActiveCompany("catalog.create");

    const body = await request.json();

    if (!body.name?.trim()) {
      return Response.json(
        { error: "El nombre es obligatorio." },
        { status: 400 }
      );
    }

    const category = await createCategory(
      company.id,
      body.name.trim()
    );

    return Response.json(category);
  } catch (error) {
    console.error("Error creating category:", error);

    return Response.json(
      { error: "No se pudo crear la categoría." },
      { status: (error as { status?: number } | null | undefined)?.status ?? 500 }
    );
  }
}