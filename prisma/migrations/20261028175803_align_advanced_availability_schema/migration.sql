-- AlterTable
ALTER TABLE "ReturnableInventoryBalance" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- RenameIndex
ALTER INDEX "ProductReservation_companyId_catalogItemId_status_startsAt_ends" RENAME TO "ProductReservation_companyId_catalogItemId_status_startsAt__idx";
