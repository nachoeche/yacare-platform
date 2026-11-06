import { prisma } from "@/lib/prisma";
import { EmploymentType, EmployeeStatus } from "@/generated/prisma/client";

function text(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function date(value: unknown) {
  if (!value) return null;
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) throw new Error("La fecha indicada no es válida.");
  return parsed;
}

function money(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) throw new Error("El costo debe ser mayor o igual a 0.");
  return parsed;
}

async function validateResource(companyId: string, resourceId: string | null, employeeId?: string) {
  if (!resourceId) return null;
  const resource = await prisma.resource.findFirst({
    where: { id: resourceId, companyId },
    select: { id: true, name: true },
  });
  if (!resource) throw new Error("El recurso seleccionado no pertenece a la empresa activa.");
  const used = await prisma.employee.findFirst({
    where: { resourceId, ...(employeeId ? { id: { not: employeeId } } : {}) },
    select: { id: true },
  });
  if (used) throw new Error("Ese recurso ya está vinculado a otro empleado.");
  return resource;
}

export async function listEmployees(companyId: string) {
  return prisma.employee.findMany({
    where: { companyId },
    orderBy: [{ status: "asc" }, { name: "asc" }],
    include: {
      resource: { select: { id: true, name: true, type: true, isActive: true } },
      documents: { orderBy: [{ expiresAt: "asc" }, { name: "asc" }] },
      _count: { select: { responsibleOperations: true } },
    },
  });
}

export async function getEmployeeOptions(companyId: string) {
  return prisma.employee.findMany({
    where: { companyId, status: EmployeeStatus.ACTIVE },
    select: { id: true, name: true, position: true },
    orderBy: { name: "asc" },
  });
}

export async function createEmployee(companyId: string, input: Record<string, unknown>) {
  const name = text(input.name);
  if (!name) throw new Error("El nombre es obligatorio.");
  const resourceId = text(input.resourceId);
  await validateResource(companyId, resourceId);

  const hireDate = date(input.hireDate);
  const terminationDate = date(input.terminationDate);
  if (hireDate && terminationDate && terminationDate < hireDate) {
    throw new Error("La fecha de egreso no puede ser anterior a la fecha de ingreso.");
  }

  const employmentType = String(input.employmentType ?? "EMPLOYEE") as EmploymentType;
  if (!Object.values(EmploymentType).includes(employmentType)) throw new Error("La forma de contratación no es válida.");

  const status = String(input.status ?? "ACTIVE") as EmployeeStatus;
  if (!Object.values(EmployeeStatus).includes(status)) throw new Error("El estado no es válido.");

  return prisma.employee.create({
    data: {
      companyId,
      resourceId,
      name,
      documentType: text(input.documentType),
      documentNumber: text(input.documentNumber),
      position: text(input.position),
      hireDate,
      terminationDate,
      employmentType,
      bankName: text(input.bankName),
      bankAccountType: text(input.bankAccountType),
      bankAccountNumber: text(input.bankAccountNumber),
      bankCbu: text(input.bankCbu),
      bankAlias: text(input.bankAlias),
      cost: money(input.cost),
      status,
      notes: text(input.notes),
    },
    include: { resource: true, documents: true },
  });
}

export async function updateEmployee(companyId: string, employeeId: string, input: Record<string, unknown>) {
  const current = await prisma.employee.findFirst({ where: { id: employeeId, companyId } });
  if (!current) throw new Error("El empleado no existe.");
  const resourceId = input.resourceId === undefined ? current.resourceId : text(input.resourceId);
  await validateResource(companyId, resourceId, employeeId);

  const hireDate = input.hireDate === undefined ? current.hireDate : date(input.hireDate);
  const terminationDate = input.terminationDate === undefined ? current.terminationDate : date(input.terminationDate);
  if (hireDate && terminationDate && terminationDate < hireDate) {
    throw new Error("La fecha de egreso no puede ser anterior a la fecha de ingreso.");
  }

  const status = input.status === undefined ? current.status : String(input.status) as EmployeeStatus;
  if (!Object.values(EmployeeStatus).includes(status)) throw new Error("El estado no es válido.");
  const employmentType = input.employmentType === undefined ? current.employmentType : String(input.employmentType) as EmploymentType;
  if (!Object.values(EmploymentType).includes(employmentType)) throw new Error("La forma de contratación no es válida.");

  const name = input.name === undefined ? current.name : text(input.name);
  if (!name) throw new Error("El nombre es obligatorio.");

  return prisma.$transaction(async (tx) => {
    const updated = await tx.employee.update({
      where: { id: employeeId },
      data: {
        resourceId,
        name,
        documentType: input.documentType === undefined ? current.documentType : text(input.documentType),
        documentNumber: input.documentNumber === undefined ? current.documentNumber : text(input.documentNumber),
        position: input.position === undefined ? current.position : text(input.position),
        hireDate,
        terminationDate,
        employmentType,
        bankName: input.bankName === undefined ? current.bankName : text(input.bankName),
        bankAccountType: input.bankAccountType === undefined ? current.bankAccountType : text(input.bankAccountType),
        bankAccountNumber: input.bankAccountNumber === undefined ? current.bankAccountNumber : text(input.bankAccountNumber),
        bankCbu: input.bankCbu === undefined ? current.bankCbu : text(input.bankCbu),
        bankAlias: input.bankAlias === undefined ? current.bankAlias : text(input.bankAlias),
        cost: input.cost === undefined ? current.cost : money(input.cost),
        status,
        notes: input.notes === undefined ? current.notes : text(input.notes),
      },
      include: { resource: true, documents: true },
    });

    // Preserve the historical textual snapshot while keeping linked Operations current.
    if (current.name !== updated.name) {
      await tx.operation.updateMany({
        where: { companyId, responsibleEmployeeId: employeeId },
        data: { responsibleName: updated.name },
      });
    }
    return updated;
  });
}

export async function deleteEmployee(companyId: string, employeeId: string) {
  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, companyId },
    include: { _count: { select: { responsibleOperations: true } } },
  });
  if (!employee) throw new Error("El empleado no existe.");
  if (employee._count.responsibleOperations > 0) {
    throw new Error("El empleado tiene historial operativo. Desactivalo o marcá su egreso en lugar de eliminarlo.");
  }
  return prisma.employee.delete({ where: { id: employeeId } });
}

export async function addEmployeeDocument(companyId: string, employeeId: string, input: Record<string, unknown>) {
  const employee = await prisma.employee.findFirst({ where: { id: employeeId, companyId }, select: { id: true } });
  if (!employee) throw new Error("El empleado no existe.");
  const name = text(input.name);
  if (!name) throw new Error("El nombre del documento es obligatorio.");
  return prisma.employeeDocument.create({
    data: {
      employeeId,
      name,
      type: text(input.type),
      fileName: text(input.fileName),
      fileUrl: text(input.fileUrl),
      expiresAt: date(input.expiresAt),
      notes: text(input.notes),
    },
  });
}

export async function deleteEmployeeDocument(companyId: string, employeeId: string, documentId: string) {
  const document = await prisma.employeeDocument.findFirst({
    where: { id: documentId, employeeId, employee: { companyId } },
    select: { id: true },
  });
  if (!document) throw new Error("El documento no existe.");
  return prisma.employeeDocument.delete({ where: { id: documentId } });
}
