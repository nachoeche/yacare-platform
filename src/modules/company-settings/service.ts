import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { deletePrivateFile, storePrivateFile, readPrivateFile } from "@/modules/documents/storage";

const FIELDS = ["name", "legalName", "taxId", "email", "phone", "website", "address", "city", "province", "postalCode", "country", "timeZone"] as const;
type Field = (typeof FIELDS)[number];
export const COMPANY_SETTINGS_SELECT = { id: true, slug: true, name: true, legalName: true, taxId: true, email: true, phone: true, website: true, address: true, city: true, province: true, postalCode: true, country: true, timeZone: true, logoDocumentId: true } as const;

export async function readCompanySettings(companyId: string) {
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: COMPANY_SETTINGS_SELECT });
  if (!company) throw new Error("La empresa activa no existe.");
  return company;
}

export function validateCompanySettings(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Datos de empresa inválidos.");
  const body = input as Record<string, unknown>;
  for (const key of Object.keys(body)) if (!FIELDS.includes(key as Field)) throw new Error(`Campo no editable: ${key}.`);
  const patch: Record<string, string | null> = {};
  for (const key of FIELDS) {
    if (!(key in body)) continue;
    if (typeof body[key] !== "string" && body[key] !== null) throw new Error(`Valor inválido para ${key}.`);
    const value = String(body[key] ?? "").trim();
    if (value.length > (key === "address" ? 300 : 160)) throw new Error(`El campo ${key} es demasiado largo.`);
    if (key === "name" && !value) throw new Error("El nombre comercial es obligatorio.");
    if (key === "timeZone") {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: value });
      } catch {
        throw new Error("Zona horaria inválida.");
    }
      patch[key] = value;
    } else patch[key] = value || (key === "name" ? "" : null);
    if (key === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new Error("Email inválido.");
    if (key === "website" && value) {
      try { if (!["https:", "http:"].includes(new URL(value).protocol)) throw new Error(); }
      catch { throw new Error("El sitio web debe ser una URL HTTP(S) válida."); }
    }
  }
  return patch;
}

export async function updateCompanySettings(companyId: string, actorUserId: string, input: unknown) {
  const patch = validateCompanySettings(input);
  return prisma.$transaction(async (tx) => {
    // Lock serializes concurrent edits, preserving accurate before/after history.
    await tx.$queryRaw`SELECT id FROM "Company" WHERE id = ${companyId} FOR UPDATE`;
    const before = await tx.company.findUnique({ where: { id: companyId }, select: COMPANY_SETTINGS_SELECT });
    if (!before) throw new Error("La empresa activa no existe.");
    const changes = Object.entries(patch).filter(([key, value]) => before[key as Field] !== value);
    if (!changes.length) return before;
    const after = await tx.company.update({ where: { id: companyId }, data: patch, select: COMPANY_SETTINGS_SELECT });
    const identityFields = new Set(["name", "legalName", "taxId"]);
    for (const [key, value] of changes) {
      if (identityFields.has(key)) await tx.companyHistory.create({ data: { companyId, actorUserId, field: key, previousValue: before[key as Field] ?? null, nextValue: value } });
    }
    await recordAuditLog({ db: tx, companyId, userId: actorUserId, action: AUDIT_ACTIONS.COMPANY_SETTINGS_CHANGE, entityType: "Company", entityId: companyId,
      before: Object.fromEntries(changes.map(([key]) => [key, before[key as Field]])), after: Object.fromEntries(changes) });
    return after;
  });
}

function assertLogoSignature(mime: string, bytes: Buffer) {
  const png = bytes.length >= 8 && bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = bytes.length >= 12 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP";
  if (!(mime === "image/png" && png || mime === "image/jpeg" && jpeg || mime === "image/webp" && webp)) throw new Error("El logo debe ser PNG, JPG o WebP válido.");
}

export async function updateCompanyLogo(companyId: string, actorUserId: string, file: File | null) {
  if (file && (file.size > 2 * 1024 * 1024 || file.size === 0)) throw new Error("El logo debe pesar entre 1 byte y 2 MB.");
  if (file) assertLogoSignature(file.type, Buffer.from(await file.arrayBuffer()));
  const stored = file ? await storePrivateFile(companyId, file) : null;
  try {
    const outcome = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Company" WHERE id = ${companyId} FOR UPDATE`;
      const before = await tx.company.findUnique({ where: { id: companyId }, select: { logoDocumentId: true } });
      if (!before) throw new Error("Empresa no encontrada.");
      const doc = stored ? await tx.document.create({ data: { companyId, entityType: "COMPANY", entityId: companyId, uploadedBy: actorUserId, ...stored } }) : null;
      await tx.company.update({ where: { id: companyId }, data: { logoDocumentId: doc?.id ?? null } });
      await recordAuditLog({ db: tx, companyId, userId: actorUserId, action: AUDIT_ACTIONS.COMPANY_BRANDING_CHANGE, entityType: "Company", entityId: companyId, before: { logoDocumentId: before.logoDocumentId }, after: { logoDocumentId: doc?.id ?? null } });
      return { logoDocumentId: doc?.id ?? null };
    });
    // Historical documents may reference old branding; retain previous private blob.
    return outcome;
  } catch (error) {
    if (stored) await deletePrivateFile(stored.storageKey);
    throw error;
  }
}

export async function readCompanyLogo(companyId: string) {
  const company = await prisma.company.findUnique({ where: { id: companyId }, select: { logoDocumentId: true } });
  if (!company?.logoDocumentId) return null;
  const doc = await prisma.document.findFirst({ where: { id: company.logoDocumentId, companyId, entityType: "COMPANY", entityId: companyId } });
  if (!doc) return null;
  return { mimeType: doc.mimeType, bytes: await readPrivateFile(doc.storageKey) };
}
