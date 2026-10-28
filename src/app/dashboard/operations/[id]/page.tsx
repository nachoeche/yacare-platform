import { notFound } from "next/navigation";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  getOperationBuilderOptions,
  getOperationById,
} from "@/modules/operations/queries";

import {
  calculateOperationRequirements,
} from "@/modules/operations/calculations";

import {
  OperationBuilderClient,
} from "@/components/operations/operation-builder-client";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function OperationPage({
  params,
}: PageProps) {
  const { id } = await params;

  const { company, tenant } =
    await getActiveCompany("operations.read");

  const operation =
    await getOperationById(
      company.id,
      id
    );

  if (!operation) {
    notFound();
  }

  const [
    options,
    requirements,
  ] = await Promise.all([
    getOperationBuilderOptions(
      company.id
    ),

    calculateOperationRequirements(
      company.id,
      id
    ),
  ]);

  const serializedOperation = {
    id: operation.id,

    name: operation.name,

    description:
      operation.description,

    type: operation.type,

    origin: operation.origin,

    status: operation.status,

    startsAt:
      operation.startsAt
        ? operation.startsAt.toISOString()
        : null,

    endsAt:
      operation.endsAt
        ? operation.endsAt.toISOString()
        : null,

    deliveryAt:
      operation.deliveryAt
        ? operation.deliveryAt.toISOString()
        : null,

    pickupAt:
      operation.pickupAt
        ? operation.pickupAt.toISOString()
        : null,

    responsibleName:
      operation.responsibleName,

    location:
      operation.location,

    internalNotes:
      operation.internalNotes,

    client: operation.client
      ? {
          id:
            operation.client.id,

          name:
            operation.client.name,
        }
      : null,

    quote: operation.quote
      ? {
          id:
            operation.quote.id,

          title:
            operation.quote.title,
        }
      : null,

    groups:
      operation.groups.map(
        (group) => ({
          id:
            group.id,

          parentGroupId:
            group.parentGroupId,

          sourcePackId:
            group.sourcePackId,

          sourceQuoteGroupId:
            group.sourceQuoteGroupId,

          name:
            group.name,

          description:
            group.description,

          quantity:
            Number(
              group.quantity
            ),

          position:
            group.position,
        })
      ),

    items:
      operation.items.map(
        (item) => ({
          id:
            item.id,

          groupId:
            item.groupId,

          sourceQuoteItemId:
            item.sourceQuoteItemId,

          sourceCatalogItemId:
            item.sourceCatalogItemId,

          sourceResourceId:
            item.sourceResourceId,

          type:
            item.type,

          name:
            item.name,

          description:
            item.description,

          unit:
            item.unit,

          quantity:
            Number(
              item.quantity
            ),

          unitCost:
            Number(
              item.unitCost
            ),

          position:
            item.position,
        })
      ),
  };

  const serializedClients =
    options.clients.map(
      (client) => ({
        id:
          client.id,

        name:
          client.name,
      })
    );

  const serializedCatalogItems =
    options.catalogItems.map(
      (item) => ({
        id:
          item.id,

        name:
          item.name,

        description:
          item.description,

        type:
          item.type,

        unit:
          item.unit,

        cost:
          item.cost
            ? Number(
                item.cost
              )
            : 0,
      })
    );

  const serializedResources =
    options.resources.map(
      (resource) => ({
        id:
          resource.id,

        name:
          resource.name,

        description:
          resource.description,

        type:
          resource.type,

        unit:
          resource.unit,

        cost:
          resource.cost
            ? Number(
                resource.cost
              )
            : 0,
      })
    );

  const serializedPacks =
    options.packs.map(
      (pack) => ({
        id:
          pack.id,

        name:
          pack.name,

        description:
          pack.description,
      })
    );

  return (
    <OperationBuilderClient
      operation={
        serializedOperation
      }
      clients={
        serializedClients
      }
      catalogItems={
        serializedCatalogItems
      }
      resources={
        serializedResources
      }
      packs={
        serializedPacks
      }
      requirements={
        requirements
      }
      canManageInventory={
        tenant.permissions.includes("inventory.adjust")
      }
    />
  );
}