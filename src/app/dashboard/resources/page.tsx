import {
  ResourcesPageClient,
} from "@/components/resources/resources-page-client";

import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getResources,
} from "@/modules/resources/queries";

export default async function ResourcesPage() {
  const { company } =
    await getActiveCompany("resources.read");

  const resources =
    await getResources(company.id);

  const serializedResources =
    resources.map((resource) => ({
      id: resource.id,

      name: resource.name,

      description:
        resource.description,

      type:
        resource.type,

      unit:
        resource.unit,

      cost:
        resource.cost?.toString() ??
        null,

      price:
        resource.price?.toString() ??
        null,

      capacity:
        resource.capacity?.toString() ??
        null,

      capacityUnit:
        resource.capacityUnit,

      totalQuantity:
        resource.totalQuantity.toString(),

      releasePolicy:
        resource.releasePolicy,

      isActive:
        resource.isActive,

      createdAt:
        resource.createdAt.toISOString(),

      updatedAt:
        resource.updatedAt.toISOString(),

      canDelete:
        Object.values(resource._count).every((count) => count === 0),

      deleteBlockedReason:
        Object.values(resource._count).some((count) => count > 0)
          ? "Este recurso ya fue utilizado en packs, presupuestos, operaciones o reservas."
          : null,
    }));

  return (
    <ResourcesPageClient
      companyName={company.name}
      resources={serializedResources}
    />
  );
}