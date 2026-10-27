import { notFound } from "next/navigation";

import { getActiveCompany } from "@/modules/companies/get-active-company";

import {
  getOperationById,
} from "@/modules/operations/queries";

import {
  calculateOperationRequirements,
} from "@/modules/operations/calculations";

import {
  OperationOperationalView,
} from "@/components/operations/operation-operational-view";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function OperationOperationalPage({
  params,
}: PageProps) {
  const { id } = await params;

  const { company } =
    await getActiveCompany("operations.read");

  const operation =
    await getOperationById(
      company.id,
      id
    );

  if (!operation) {
    notFound();
  }

  const requirements =
    await calculateOperationRequirements(
      company.id,
      id
    );

  return (
    <OperationOperationalView
      companyName={
        company.name
      }
      operation={{
        id:
          operation.id,

        name:
          operation.name,

        description:
          operation.description,

        type:
          operation.type,

        status:
          operation.status,

        origin:
          operation.origin,

        startsAt:
          operation.startsAt
            ?.toISOString() ??
          null,

        endsAt:
          operation.endsAt
            ?.toISOString() ??
          null,

        location:
          operation.location,

        internalNotes:
          operation.internalNotes,

        client:
          operation.client
            ? {
                id:
                  operation.client
                    .id,
                name:
                  operation.client
                    .name,
              }
            : null,

        quote:
          operation.quote
            ? {
                id:
                  operation.quote.id,
                title:
                  operation.quote
                    .title,
              }
            : null,
      }}
      requirements={
        requirements
      }
    />
  );
}