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
    await getActiveCompany();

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
    }));

  return (
    <ResourcesPageClient
      companyName={company.name}
      resources={serializedResources}
    />
  );
}