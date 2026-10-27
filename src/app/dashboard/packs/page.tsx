import {
  PacksPageClient,
} from "@/components/packs/packs-page-client";

import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getPackBuilderOptions,
  getPacks,
} from "@/modules/packs/queries";

import {
  calculatePackTotals,
} from "@/modules/packs/cost";

export default async function PacksPage() {
  const { company } =
    await getActiveCompany("packs.read");

  const [
    packs,
    builderOptions,
  ] = await Promise.all([
    getPacks(company.id),
    getPackBuilderOptions(
      company.id
    ),
  ]);

  const serializedPacks =
    await Promise.all(
      packs.map(async (pack) => {
        const totals =
          await calculatePackTotals(
            company.id,
            pack.id
          );

        return {
          id: pack.id,
          name: pack.name,
          description:
            pack.description,

          calculatedCost:
            totals.cost,

          calculatedPrice:
            totals.price,

          profit:
            totals.profit,

          marginPercentage:
            totals.marginPercentage,

          catalogItemsCount:
            pack.catalogItems.length,

          resourcesCount:
            pack.resources.length,

          childPacksCount:
            pack.childPacks.length,

          isActive:
            pack.isActive,

          createdAt:
            pack.createdAt.toISOString(),

          updatedAt:
            pack.updatedAt.toISOString(),

          canDelete:
            pack._count.quoteGroups === 0 &&
            pack._count.parentPacks === 0 &&
            pack._count.operationGroups === 0,

          deleteBlockedReason:
            pack._count.quoteGroups > 0 ||
            pack._count.parentPacks > 0 ||
            pack._count.operationGroups > 0
              ? "Este pack ya fue utilizado por otro pack, un presupuesto o una operación."
              : null,
        };
      })
    );

  const serializedCatalogItems =
    builderOptions.catalogItems.map(
      (item) => ({
        id: item.id,
        name: item.name,
        type: item.type,
        unit: item.unit,

        cost:
          item.cost?.toString() ??
          null,

        price:
          item.price?.toString() ??
          null,
      })
    );

  const serializedResources =
    builderOptions.resources.map(
      (resource) => ({
        id: resource.id,
        name: resource.name,
        type: resource.type,
        unit: resource.unit,

        cost:
          resource.cost?.toString() ??
          null,

        price:
          resource.price?.toString() ??
          null,
      })
    );

  const serializedChildPacks =
    await Promise.all(
      builderOptions.packs.map(
        async (pack) => {
          const totals =
            await calculatePackTotals(
              company.id,
              pack.id
            );

          return {
            id: pack.id,
            name: pack.name,

            description:
              pack.description,

            calculatedCost:
              totals.cost,

            calculatedPrice:
              totals.price,
          };
        }
      )
    );

  return (
    <PacksPageClient
      companyName={company.name}
      packs={serializedPacks}
      builderOptions={{
        catalogItems:
          serializedCatalogItems,

        resources:
          serializedResources,

        packs:
          serializedChildPacks,
      }}
    />
  );
}