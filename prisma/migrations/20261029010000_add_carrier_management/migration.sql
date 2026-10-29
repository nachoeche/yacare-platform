CREATE TYPE "CarrierType" AS ENUM ('INTERNAL', 'EXTERNAL');
CREATE TYPE "VehicleType" AS ENUM ('CAR', 'VAN', 'TRUCK', 'MOTORCYCLE', 'TRAILER', 'OTHER');

CREATE TABLE "Carrier" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "legalName" TEXT,
  "taxId" TEXT,
  "phone" TEXT,
  "type" "CarrierType" NOT NULL DEFAULT 'EXTERNAL',
  "paymentMethod" TEXT,
  "paymentTerms" TEXT,
  "bankName" TEXT,
  "bankCbu" TEXT,
  "bankAlias" TEXT,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Carrier_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Vehicle" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "carrierId" TEXT,
  "name" TEXT NOT NULL,
  "plate" TEXT,
  "type" "VehicleType" NOT NULL DEFAULT 'OTHER',
  "brand" TEXT,
  "model" TEXT,
  "capacity" TEXT,
  "notes" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Vehicle_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Operation" ADD COLUMN "carrierId" TEXT;
ALTER TABLE "Operation" ADD COLUMN "vehicleId" TEXT;
ALTER TABLE "Operation" ADD COLUMN "pickupCarrierId" TEXT;
ALTER TABLE "Operation" ADD COLUMN "pickupVehicleId" TEXT;
ALTER TABLE "DeliveryNote" ADD COLUMN "carrierId" TEXT;
ALTER TABLE "DeliveryNote" ADD COLUMN "vehicleId" TEXT;
ALTER TABLE "Delivery" ADD COLUMN "carrierId" TEXT;
ALTER TABLE "Delivery" ADD COLUMN "vehicleId" TEXT;

CREATE UNIQUE INDEX "Carrier_companyId_taxId_key" ON "Carrier"("companyId", "taxId");
CREATE INDEX "Carrier_companyId_idx" ON "Carrier"("companyId");
CREATE INDEX "Carrier_name_idx" ON "Carrier"("name");
CREATE INDEX "Carrier_type_idx" ON "Carrier"("type");
CREATE INDEX "Carrier_isActive_idx" ON "Carrier"("isActive");
CREATE UNIQUE INDEX "Vehicle_companyId_plate_key" ON "Vehicle"("companyId", "plate");
CREATE INDEX "Vehicle_companyId_idx" ON "Vehicle"("companyId");
CREATE INDEX "Vehicle_carrierId_idx" ON "Vehicle"("carrierId");
CREATE INDEX "Vehicle_type_idx" ON "Vehicle"("type");
CREATE INDEX "Vehicle_isActive_idx" ON "Vehicle"("isActive");
CREATE INDEX "Operation_carrierId_idx" ON "Operation"("carrierId");
CREATE INDEX "Operation_vehicleId_idx" ON "Operation"("vehicleId");
CREATE INDEX "Operation_pickupCarrierId_idx" ON "Operation"("pickupCarrierId");
CREATE INDEX "Operation_pickupVehicleId_idx" ON "Operation"("pickupVehicleId");
CREATE INDEX "DeliveryNote_carrierId_idx" ON "DeliveryNote"("carrierId");
CREATE INDEX "DeliveryNote_vehicleId_idx" ON "DeliveryNote"("vehicleId");
CREATE INDEX "Delivery_carrierId_idx" ON "Delivery"("carrierId");
CREATE INDEX "Delivery_vehicleId_idx" ON "Delivery"("vehicleId");

ALTER TABLE "Carrier" ADD CONSTRAINT "Carrier_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Vehicle" ADD CONSTRAINT "Vehicle_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "Carrier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "Carrier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_pickupCarrierId_fkey" FOREIGN KEY ("pickupCarrierId") REFERENCES "Carrier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_pickupVehicleId_fkey" FOREIGN KEY ("pickupVehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DeliveryNote" ADD CONSTRAINT "DeliveryNote_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "Carrier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "DeliveryNote" ADD CONSTRAINT "DeliveryNote_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "Carrier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Delivery" ADD CONSTRAINT "Delivery_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "Permission" ("id", "key", "name", "description", "createdAt", "updatedAt") VALUES
  (gen_random_uuid()::text, 'carriers.read', 'Ver transportistas', 'Consultar transportistas y vehículos.', NOW(), NOW()),
  (gen_random_uuid()::text, 'carriers.create', 'Crear transportistas', 'Crear transportistas y vehículos.', NOW(), NOW()),
  (gen_random_uuid()::text, 'carriers.update', 'Editar transportistas', 'Modificar transportistas, vehículos y datos de pago.', NOW(), NOW()),
  (gen_random_uuid()::text, 'carriers.delete', 'Eliminar transportistas', 'Eliminar transportistas y vehículos cuando no poseen historial operativo.', NOW(), NOW())
ON CONFLICT ("key") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId", "createdAt")
SELECT r."id", p."id", NOW()
FROM "Role" r
JOIN "Permission" p ON p."key" IN ('carriers.read','carriers.create','carriers.update','carriers.delete')
WHERE r."key" IN ('OWNER','ADMIN')
ON CONFLICT DO NOTHING;
