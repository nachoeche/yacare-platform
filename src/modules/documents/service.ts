import { DocumentEntityType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { deletePrivateFile, readPrivateFile, storePrivateFile } from "@/modules/documents/storage";
import type { PermissionKey } from "@/modules/rbac/permissions";

export type DocumentAction = "read" | "manage";

const ENTITY_PERMISSIONS: Record<DocumentEntityType, { read: PermissionKey; manage: PermissionKey }> = {
  COMPANY: { read: "company.read", manage: "company.manage" },
  EMPLOYEE: { read: "employees.read", manage: "employees.update" },
  EXPENSE: { read: "expenses.read", manage: "expenses.update" },
};

export function parseEntityType(value: unknown): DocumentEntityType {
  const entityType = String(value ?? "").toUpperCase() as DocumentEntityType;
  if (!Object.values(DocumentEntityType).includes(entityType)) throw new Error("El tipo de entidad no es válido.");
  return entityType;
}

export function entityPermission(entityType: DocumentEntityType, action: DocumentAction) {
  return ENTITY_PERMISSIONS[entityType][action];
}

export async function validateDocumentEntity(companyId: string, entityType: DocumentEntityType, entityId: string) {
  if (!entityId) throw new Error("La entidad asociada es obligatoria.");
  if (entityType === DocumentEntityType.COMPANY) {
    if (companyId !== entityId) throw new Error("La empresa activa no coincide con el documento.");
    const entity = await prisma.company.findUnique({ where: { id: companyId }, select: { id: true, name: true } });
    if (!entity) throw new Error("La empresa asociada no existe.");
    return entity;
  }
  if (entityType === DocumentEntityType.EMPLOYEE) {
    const entity = await prisma.employee.findFirst({ where: { id: entityId, companyId }, select: { id: true, name: true } });
    if (!entity) throw new Error("La entidad asociada no existe en la empresa activa.");
    return entity;
  }
  const entity = await prisma.expense.findFirst({ where: { id: entityId, companyId }, select: { id: true, description: true } });
  if (!entity) throw new Error("La entidad asociada no existe en la empresa activa.");
  return entity;
}

export async function listDocuments(companyId: string, entityType: DocumentEntityType, entityId: string) {
  await validateDocumentEntity(companyId, entityType, entityId);
  return prisma.document.findMany({
    where: { companyId, entityType, entityId },
    select: { id: true, entityType: true, entityId: true, originalName: true, mimeType: true, size: true, uploadedBy: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createDocument(input: { companyId: string; entityType: DocumentEntityType; entityId: string; uploadedBy: string; file: File }) {
  await validateDocumentEntity(input.companyId, input.entityType, input.entityId);
  const stored = await storePrivateFile(input.companyId, input.file);
  try {
    return await prisma.document.create({
      data: { companyId: input.companyId, entityType: input.entityType, entityId: input.entityId, uploadedBy: input.uploadedBy, ...stored },
      select: { id: true, entityType: true, entityId: true, originalName: true, mimeType: true, size: true, uploadedBy: true, createdAt: true },
    });
  } catch (error) {
    await deletePrivateFile(stored.storageKey);
    throw error;
  }
}

async function scopedDocument(companyId: string, entityType: DocumentEntityType, entityId: string, documentId: string) {
  const document = await prisma.document.findFirst({ where: { id: documentId, companyId, entityType, entityId } });
  if (!document) throw new Error("El documento no existe para la entidad autorizada.");
  return document;
}

export async function getDocumentForDownload(companyId: string, entityType: DocumentEntityType, entityId: string, documentId: string) {
  await validateDocumentEntity(companyId, entityType, entityId);
  const document = await scopedDocument(companyId, entityType, entityId, documentId);
  return { document, bytes: await readPrivateFile(document.storageKey) };
}

export async function removeDocument(companyId: string, entityType: DocumentEntityType, entityId: string, documentId: string) {
  await validateDocumentEntity(companyId, entityType, entityId);
  const document = await scopedDocument(companyId, entityType, entityId, documentId);
  await prisma.document.delete({ where: { id: document.id } });
  await deletePrivateFile(document.storageKey);
  return document;
}
