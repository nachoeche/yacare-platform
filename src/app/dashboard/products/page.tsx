import { getCatalogItems } from "@/modules/catalog/queries";
import { getActiveCompany } from "@/modules/companies/get-active-company";

export default async function ProductsPage() {
  const { company } = await getActiveCompany();

  const items = await getCatalogItems(company.id);

  return (
    <div>
      <h1 className="text-3xl font-semibold">
        Catálogo
      </h1>

      <p className="mt-2 text-neutral-500">
        Gestioná productos y servicios de {company.name}.
      </p>

      <div className="mt-8">
        {items.length === 0 ? (
          <p className="text-neutral-500">
            Todavía no hay ítems cargados.
          </p>
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                {item.name} — {item.type}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}