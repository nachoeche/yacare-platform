import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { readPrivateFile } from "@/modules/documents/storage";

type Db = Prisma.TransactionClient | typeof prisma;
export type BrandingEntity = "QUOTE" | "DELIVERY_NOTE" | "INVOICE";

/** Once an issued document is frozen, subsequent changes to Company do not rewrite its identity. */
export async function captureBrandingSnapshot(db: Db, companyId: string, entityType: BrandingEntity, entityId: string) {
  const company = await db.company.findUnique({ where: { id: companyId }, select: { name: true, legalName: true, taxId: true, logoDocumentId: true } });
  if (!company) throw new Error("Empresa no encontrada al congelar branding.");
  return db.companyBrandingSnapshot.upsert({
    where: { companyId_entityType_entityId: { companyId, entityType, entityId } },
    create: { companyId, entityType, entityId, ...company },
    update: {},
  });
}

export async function resolveDocumentBranding(companyId: string, entityType?: BrandingEntity, entityId?: string) {
  const snapshot = entityType && entityId ? await prisma.companyBrandingSnapshot.findUnique({ where: { companyId_entityType_entityId: { companyId, entityType, entityId } } }) : null;
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { name: true, legalName: true, taxId: true, logoDocumentId: true } });
  if (!company) throw new Error("Empresa no encontrada.");
  const identity = snapshot ?? company;
  let logoDataUri: string | null = null;
  if (identity.logoDocumentId) {
    const document = await prisma.document.findFirst({ where: { id: identity.logoDocumentId, companyId, entityType: "COMPANY", entityId: companyId } });
    if (document && ["image/png", "image/jpeg"].includes(document.mimeType)) {
      // @react-pdf/renderer supports PNG/JPG data URIs. WebP remains available in the UI.
      const bytes = await readPrivateFile(document.storageKey);
      logoDataUri = `data:${document.mimeType};base64,${bytes.toString("base64")}`;
    }
  }
  return { name: identity.name, legalName: identity.legalName, taxId: identity.taxId, logoDataUri, snapshotCaptured: Boolean(snapshot) };
}
