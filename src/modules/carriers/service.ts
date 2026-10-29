import { CarrierType, VehicleType } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const clean = (value?: string | null) => value?.trim() || null;

export async function listCarriers(companyId: string) {
  return prisma.carrier.findMany({
    where: { companyId },
    include: { vehicles: { orderBy: { name: "asc" } } },
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
  });
}

export async function carrierOptions(companyId: string) {
  return prisma.carrier.findMany({
    where: { companyId, isActive: true },
    select: { id: true, name: true, legalName: true, type: true, vehicles: { where: { isActive: true }, select: { id: true, name: true, plate: true, type: true } } },
    orderBy: { name: "asc" },
  });
}

export async function createCarrier(companyId: string, input: any) {
  if (!String(input.name ?? "").trim()) throw new Error("El nombre del transportista es obligatorio.");
  return prisma.carrier.create({ data: {
    companyId, name: String(input.name).trim(), legalName: clean(input.legalName), taxId: clean(input.taxId), phone: clean(input.phone),
    type: input.type === CarrierType.INTERNAL ? CarrierType.INTERNAL : CarrierType.EXTERNAL,
    paymentMethod: clean(input.paymentMethod), paymentTerms: clean(input.paymentTerms), bankName: clean(input.bankName), bankCbu: clean(input.bankCbu), bankAlias: clean(input.bankAlias), notes: clean(input.notes), isActive: input.isActive !== false,
  }});
}

export async function updateCarrier(companyId: string, id: string, input: any) {
  const current = await prisma.carrier.findFirst({ where: { id, companyId } });
  if (!current) throw new Error("El transportista no existe.");
  if (!String(input.name ?? "").trim()) throw new Error("El nombre del transportista es obligatorio.");
  return prisma.carrier.update({ where: { id }, data: {
    name: String(input.name).trim(), legalName: clean(input.legalName), taxId: clean(input.taxId), phone: clean(input.phone),
    type: input.type === CarrierType.INTERNAL ? CarrierType.INTERNAL : CarrierType.EXTERNAL,
    paymentMethod: clean(input.paymentMethod), paymentTerms: clean(input.paymentTerms), bankName: clean(input.bankName), bankCbu: clean(input.bankCbu), bankAlias: clean(input.bankAlias), notes: clean(input.notes), isActive: input.isActive !== false,
  }});
}

export async function deleteCarrier(companyId: string, id: string) {
  const carrier = await prisma.carrier.findFirst({ where: { id, companyId }, include: { _count: { select: { operations: true, pickupOperations: true, deliveryNotes: true, deliveries: true } } } });
  if (!carrier) throw new Error("El transportista no existe.");
  const used = carrier._count.operations + carrier._count.pickupOperations + carrier._count.deliveryNotes + carrier._count.deliveries;
  if (used > 0) throw new Error("El transportista posee historial operativo. Desactivalo en lugar de eliminarlo.");
  await prisma.carrier.delete({ where: { id } });
}

export async function createVehicle(companyId: string, carrierId: string | null, input: any) {
  if (!String(input.name ?? "").trim()) throw new Error("El nombre del vehículo es obligatorio.");
  if (carrierId) {
    const carrier = await prisma.carrier.findFirst({ where: { id: carrierId, companyId } });
    if (!carrier) throw new Error("El transportista no existe.");
  }
  return prisma.vehicle.create({ data: { companyId, carrierId, name: String(input.name).trim(), plate: clean(input.plate), type: Object.values(VehicleType).includes(input.type) ? input.type : VehicleType.OTHER, brand: clean(input.brand), model: clean(input.model), dimensions: clean(input.dimensions), capacity: clean(input.capacity), notes: clean(input.notes), isActive: input.isActive !== false } });
}

export async function deleteVehicle(companyId: string, id: string) {
  const vehicle = await prisma.vehicle.findFirst({ where: { id, companyId }, include: { _count: { select: { operations: true, pickupOperations: true, deliveryNotes: true, deliveries: true } } } });
  if (!vehicle) throw new Error("El vehículo no existe.");
  const used = vehicle._count.operations + vehicle._count.pickupOperations + vehicle._count.deliveryNotes + vehicle._count.deliveries;
  if (used > 0) throw new Error("El vehículo posee historial operativo y no puede eliminarse.");
  await prisma.vehicle.delete({ where: { id } });
}

export async function validateCarrierVehicle(companyId: string, carrierId?: string | null, vehicleId?: string | null) {
  let carrier = null; let vehicle = null;
  if (carrierId) {
    carrier = await prisma.carrier.findFirst({ where: { id: carrierId, companyId, isActive: true } });
    if (!carrier) throw new Error("El transportista seleccionado no es válido.");
  }
  if (vehicleId) {
    vehicle = await prisma.vehicle.findFirst({ where: { id: vehicleId, companyId, isActive: true } });
    if (!vehicle) throw new Error("El vehículo seleccionado no es válido.");
    if (carrierId && vehicle.carrierId && vehicle.carrierId !== carrierId) throw new Error("El vehículo seleccionado pertenece a otro transportista.");
  }
  return { carrier, vehicle };
}
