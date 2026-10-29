import {
  SupplierClassification,
  SupplierFiscalCondition,
  SupplierStatus,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function enumValue<T extends Record<string, string>>(
  enumObject: T,
  value: unknown,
  fallback: T[keyof T]
) {
  const candidate = String(value ?? fallback) as T[keyof T];
  return Object.values(enumObject).includes(candidate) ? candidate : fallback;
}

export async function listSuppliers(companyId: string) {
  return prisma.supplier.findMany({
    where: { companyId },
    include: {
      contacts: { orderBy: [{ isPrimary: "desc" }, { name: "asc" }] },
      _count: { select: { subrentals: true, purchaseOrders: true, goodsReceipts: true, expenses: true, recurringExpenses: true } },
    },
    orderBy: [{ status: "asc" }, { legalName: "asc" }],
  });
}

export async function supplierOptions(companyId: string) {
  return prisma.supplier.findMany({
    where: { companyId, status: SupplierStatus.ACTIVE },
    select: { id: true, legalName: true, tradeName: true, taxId: true, classification: true },
    orderBy: { legalName: "asc" },
  });
}

async function ensureUniqueTaxId(companyId: string, taxId: string | null, supplierId?: string) {
  if (!taxId) return;
  const existing = await prisma.supplier.findFirst({
    where: { companyId, taxId, ...(supplierId ? { id: { not: supplierId } } : {}) },
    select: { id: true },
  });
  if (existing) throw new Error("Ya existe un proveedor con ese CUIT en la empresa activa.");
}

export async function createSupplier(companyId: string, input: Record<string, unknown>) {
  const legalName = text(input.legalName);
  if (!legalName) throw new Error("La razón social es obligatoria.");
  const taxId = text(input.taxId);
  await ensureUniqueTaxId(companyId, taxId);

  const fiscalCondition = enumValue(
    SupplierFiscalCondition,
    input.fiscalCondition,
    SupplierFiscalCondition.OTHER
  );
  const classification = enumValue(
    SupplierClassification,
    input.classification,
    SupplierClassification.OTHER
  );
  const status = enumValue(SupplierStatus, input.status, SupplierStatus.ACTIVE);

  const contactName = text(input.contactName);

  return prisma.supplier.create({
    data: {
      companyId,
      legalName,
      tradeName: text(input.tradeName),
      taxId,
      fiscalCondition,
      classification,
      status,
      address: text(input.address),
      city: text(input.city),
      province: text(input.province),
      postalCode: text(input.postalCode),
      country: text(input.country) ?? "Argentina",
      bankName: text(input.bankName),
      bankAccountType: text(input.bankAccountType),
      bankAccountNumber: text(input.bankAccountNumber),
      bankCbu: text(input.bankCbu),
      bankAlias: text(input.bankAlias),
      notes: text(input.notes),
      contacts: contactName
        ? {
            create: {
              name: contactName,
              role: text(input.contactRole),
              email: text(input.contactEmail),
              phone: text(input.contactPhone),
              isPrimary: true,
            },
          }
        : undefined,
    },
    include: { contacts: true, _count: { select: { subrentals: true, purchaseOrders: true, goodsReceipts: true, expenses: true, recurringExpenses: true } } },
  });
}

export async function updateSupplier(companyId: string, supplierId: string, input: Record<string, unknown>) {
  const current = await prisma.supplier.findFirst({ where: { id: supplierId, companyId } });
  if (!current) throw new Error("El proveedor no existe.");

  const legalName = input.legalName === undefined ? current.legalName : text(input.legalName);
  if (!legalName) throw new Error("La razón social es obligatoria.");
  const taxId = input.taxId === undefined ? current.taxId : text(input.taxId);
  await ensureUniqueTaxId(companyId, taxId, supplierId);

  const fiscalCondition = input.fiscalCondition === undefined
    ? current.fiscalCondition
    : enumValue(SupplierFiscalCondition, input.fiscalCondition, current.fiscalCondition);
  const classification = input.classification === undefined
    ? current.classification
    : enumValue(SupplierClassification, input.classification, current.classification);
  const status = input.status === undefined
    ? current.status
    : enumValue(SupplierStatus, input.status, current.status);

  return prisma.supplier.update({
    where: { id: supplierId },
    data: {
      legalName,
      tradeName: input.tradeName === undefined ? current.tradeName : text(input.tradeName),
      taxId,
      fiscalCondition,
      classification,
      status,
      address: input.address === undefined ? current.address : text(input.address),
      city: input.city === undefined ? current.city : text(input.city),
      province: input.province === undefined ? current.province : text(input.province),
      postalCode: input.postalCode === undefined ? current.postalCode : text(input.postalCode),
      country: input.country === undefined ? current.country : text(input.country),
      bankName: input.bankName === undefined ? current.bankName : text(input.bankName),
      bankAccountType: input.bankAccountType === undefined ? current.bankAccountType : text(input.bankAccountType),
      bankAccountNumber: input.bankAccountNumber === undefined ? current.bankAccountNumber : text(input.bankAccountNumber),
      bankCbu: input.bankCbu === undefined ? current.bankCbu : text(input.bankCbu),
      bankAlias: input.bankAlias === undefined ? current.bankAlias : text(input.bankAlias),
      notes: input.notes === undefined ? current.notes : text(input.notes),
    },
    include: {
      contacts: { orderBy: [{ isPrimary: "desc" }, { name: "asc" }] },
      _count: { select: { subrentals: true, purchaseOrders: true, goodsReceipts: true, expenses: true, recurringExpenses: true } },
    },
  });
}

export async function deleteSupplier(companyId: string, supplierId: string) {
  const supplier = await prisma.supplier.findFirst({
    where: { id: supplierId, companyId },
    include: { _count: { select: { subrentals: true, purchaseOrders: true, goodsReceipts: true, expenses: true, recurringExpenses: true } } },
  });
  if (!supplier) throw new Error("El proveedor no existe.");
  if (supplier._count.subrentals > 0 || supplier._count.purchaseOrders > 0 || supplier._count.goodsReceipts > 0 || supplier._count.expenses > 0 || supplier._count.recurringExpenses > 0) {
    throw new Error("El proveedor posee historial. Inactivalo en lugar de eliminarlo.");
  }
  return prisma.supplier.delete({ where: { id: supplierId } });
}

export async function addSupplierContact(companyId: string, supplierId: string, input: Record<string, unknown>) {
  const supplier = await prisma.supplier.findFirst({ where: { id: supplierId, companyId }, select: { id: true } });
  if (!supplier) throw new Error("El proveedor no existe.");
  const name = text(input.name);
  if (!name) throw new Error("El nombre del contacto es obligatorio.");
  const isPrimary = input.isPrimary === true;

  return prisma.$transaction(async (tx) => {
    if (isPrimary) {
      await tx.supplierContact.updateMany({ where: { supplierId }, data: { isPrimary: false } });
    }
    return tx.supplierContact.create({
      data: {
        supplierId,
        name,
        role: text(input.role),
        email: text(input.email),
        phone: text(input.phone),
        isPrimary,
        notes: text(input.notes),
      },
    });
  });
}

export async function deleteSupplierContact(companyId: string, supplierId: string, contactId: string) {
  const contact = await prisma.supplierContact.findFirst({
    where: { id: contactId, supplierId, supplier: { companyId } },
    select: { id: true },
  });
  if (!contact) throw new Error("El contacto no existe.");
  return prisma.supplierContact.delete({ where: { id: contactId } });
}
