import { resolveDocumentBranding } from "@/modules/company-settings/branding";
import { apiErrorResponse } from "@/lib/api-error";
import {
  renderToBuffer,
} from "@react-pdf/renderer";

import {
  getActiveCompany,
} from "@/modules/companies/get-active-company";

import {
  getOperationById,
} from "@/modules/operations/queries";

import {
  calculateOperationRequirements,
} from "@/modules/operations/calculations";

import {
  OperationPdfDocument,
} from "@/components/operations/operation-pdf-document";

export const runtime =
  "nodejs";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext
) {
  try {
  const { id } =
    await context.params;

  const { company } =
    await getActiveCompany("operations.read");

  const branding = await resolveDocumentBranding(company.id);

  const operation =
    await getOperationById(
      company.id,
      id
    );

  if (!operation) {
    return Response.json(
      {
        error:
          "La operación no existe.",
      },
      {
        status: 404,
      }
    );
  }

  const requirements =
    await calculateOperationRequirements(
      company.id,
      id
    );

  const buffer =
    await renderToBuffer(
      <OperationPdfDocument
        companyLogo={branding.logoDataUri}
        companyName={
          branding.name
        }
        operation={{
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

          clientName:
            operation.client
              ?.name ??
            null,

          quoteTitle:
            operation.quote
              ?.title ??
            null,
        }}
        requirements={{
          products:
            requirements.products,

          services:
            requirements.services,

          resources:
            requirements.resources,

          estimatedCost:
            requirements.estimatedCost,
        }}
      />
    );

  const filename =
    sanitizeFilename(
      `operacion-${operation.name}.pdf`
    );

  return new Response(
    new Uint8Array(
      buffer
    ),
    {
      headers: {
        "Content-Type":
          "application/pdf",

        "Content-Disposition":
          `attachment; filename="${filename}"`,

        "Cache-Control":
          "private, no-store",
      },
    }
  );

  } catch (error) {
    return apiErrorResponse(error, "No se pudo generar el PDF de la operación.", 400);
  }
}

function sanitizeFilename(
  value: string
) {
  return value
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      ""
    )
    .replace(
      /[^a-zA-Z0-9._-]+/g,
      "-"
    )
    .replace(
      /-+/g,
      "-"
    )
    .replace(
      /^-|-$/g,
      ""
    );
}