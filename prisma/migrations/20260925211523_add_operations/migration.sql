/*
  Warnings:

  - You are about to drop the column `stockMovementId` on the `Quote` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "OperationStatus" AS ENUM ('DRAFT', 'PLANNED', 'IN_PREPARATION', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OperationType" AS ENUM ('EVENT', 'SALE', 'ORDER', 'RENTAL', 'SERVICE', 'INTERNAL', 'OTHER');

-- CreateEnum
CREATE TYPE "OperationOrigin" AS ENUM ('MANUAL', 'QUOTE');

-- CreateEnum
CREATE TYPE "OperationItemType" AS ENUM ('PRODUCT', 'SERVICE', 'RESOURCE');

-- DropForeignKey
ALTER TABLE "Quote" DROP CONSTRAINT "Quote_stockMovementId_fkey";

-- AlterTable
ALTER TABLE "Quote" DROP COLUMN "stockMovementId";

-- CreateTable
CREATE TABLE "Operation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "quoteId" TEXT,
    "clientId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" "OperationType" NOT NULL,
    "origin" "OperationOrigin" NOT NULL DEFAULT 'MANUAL',
    "status" "OperationStatus" NOT NULL DEFAULT 'DRAFT',
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "location" TEXT,
    "internalNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Operation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationGroup" (
    "id" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "sourceQuoteGroupId" TEXT,
    "sourcePackId" TEXT,
    "parentGroupId" TEXT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "quantity" DECIMAL(12,3) NOT NULL DEFAULT 1,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperationGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OperationItem" (
    "id" TEXT NOT NULL,
    "operationId" TEXT NOT NULL,
    "groupId" TEXT,
    "sourceQuoteItemId" TEXT,
    "sourceCatalogItemId" TEXT,
    "sourceResourceId" TEXT,
    "type" "OperationItemType" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "unit" TEXT,
    "quantity" DECIMAL(12,3) NOT NULL,
    "unitCost" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OperationItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Operation_companyId_idx" ON "Operation"("companyId");

-- CreateIndex
CREATE INDEX "Operation_quoteId_idx" ON "Operation"("quoteId");

-- CreateIndex
CREATE INDEX "Operation_clientId_idx" ON "Operation"("clientId");

-- CreateIndex
CREATE INDEX "Operation_type_idx" ON "Operation"("type");

-- CreateIndex
CREATE INDEX "Operation_origin_idx" ON "Operation"("origin");

-- CreateIndex
CREATE INDEX "Operation_status_idx" ON "Operation"("status");

-- CreateIndex
CREATE INDEX "Operation_startsAt_idx" ON "Operation"("startsAt");

-- CreateIndex
CREATE INDEX "Operation_createdAt_idx" ON "Operation"("createdAt");

-- CreateIndex
CREATE INDEX "OperationGroup_operationId_idx" ON "OperationGroup"("operationId");

-- CreateIndex
CREATE INDEX "OperationGroup_sourceQuoteGroupId_idx" ON "OperationGroup"("sourceQuoteGroupId");

-- CreateIndex
CREATE INDEX "OperationGroup_sourcePackId_idx" ON "OperationGroup"("sourcePackId");

-- CreateIndex
CREATE INDEX "OperationGroup_parentGroupId_idx" ON "OperationGroup"("parentGroupId");

-- CreateIndex
CREATE INDEX "OperationGroup_position_idx" ON "OperationGroup"("position");

-- CreateIndex
CREATE INDEX "OperationItem_operationId_idx" ON "OperationItem"("operationId");

-- CreateIndex
CREATE INDEX "OperationItem_groupId_idx" ON "OperationItem"("groupId");

-- CreateIndex
CREATE INDEX "OperationItem_sourceQuoteItemId_idx" ON "OperationItem"("sourceQuoteItemId");

-- CreateIndex
CREATE INDEX "OperationItem_sourceCatalogItemId_idx" ON "OperationItem"("sourceCatalogItemId");

-- CreateIndex
CREATE INDEX "OperationItem_sourceResourceId_idx" ON "OperationItem"("sourceResourceId");

-- CreateIndex
CREATE INDEX "OperationItem_type_idx" ON "OperationItem"("type");

-- CreateIndex
CREATE INDEX "OperationItem_position_idx" ON "OperationItem"("position");

-- AddForeignKey
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "Quote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Operation" ADD CONSTRAINT "Operation_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationGroup" ADD CONSTRAINT "OperationGroup_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationGroup" ADD CONSTRAINT "OperationGroup_sourceQuoteGroupId_fkey" FOREIGN KEY ("sourceQuoteGroupId") REFERENCES "QuoteGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationGroup" ADD CONSTRAINT "OperationGroup_sourcePackId_fkey" FOREIGN KEY ("sourcePackId") REFERENCES "Pack"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationGroup" ADD CONSTRAINT "OperationGroup_parentGroupId_fkey" FOREIGN KEY ("parentGroupId") REFERENCES "OperationGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationItem" ADD CONSTRAINT "OperationItem_operationId_fkey" FOREIGN KEY ("operationId") REFERENCES "Operation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationItem" ADD CONSTRAINT "OperationItem_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "OperationGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationItem" ADD CONSTRAINT "OperationItem_sourceQuoteItemId_fkey" FOREIGN KEY ("sourceQuoteItemId") REFERENCES "QuoteItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationItem" ADD CONSTRAINT "OperationItem_sourceCatalogItemId_fkey" FOREIGN KEY ("sourceCatalogItemId") REFERENCES "CatalogItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OperationItem" ADD CONSTRAINT "OperationItem_sourceResourceId_fkey" FOREIGN KEY ("sourceResourceId") REFERENCES "Resource"("id") ON DELETE SET NULL ON UPDATE CASCADE;
