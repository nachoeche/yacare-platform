-- CreateTable
CREATE TABLE "Pack" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackCatalogItem" (
    "id" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "catalogItemId" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,

    CONSTRAINT "PackCatalogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackResource" (
    "id" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,

    CONSTRAINT "PackResource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PackPack" (
    "id" TEXT NOT NULL,
    "parentPackId" TEXT NOT NULL,
    "childPackId" TEXT NOT NULL,
    "quantity" DECIMAL(12,3) NOT NULL,

    CONSTRAINT "PackPack_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Pack_companyId_idx" ON "Pack"("companyId");

-- CreateIndex
CREATE INDEX "Pack_name_idx" ON "Pack"("name");

-- CreateIndex
CREATE INDEX "Pack_isActive_idx" ON "Pack"("isActive");

-- CreateIndex
CREATE INDEX "PackCatalogItem_packId_idx" ON "PackCatalogItem"("packId");

-- CreateIndex
CREATE INDEX "PackCatalogItem_catalogItemId_idx" ON "PackCatalogItem"("catalogItemId");

-- CreateIndex
CREATE UNIQUE INDEX "PackCatalogItem_packId_catalogItemId_key" ON "PackCatalogItem"("packId", "catalogItemId");

-- CreateIndex
CREATE INDEX "PackResource_packId_idx" ON "PackResource"("packId");

-- CreateIndex
CREATE INDEX "PackResource_resourceId_idx" ON "PackResource"("resourceId");

-- CreateIndex
CREATE UNIQUE INDEX "PackResource_packId_resourceId_key" ON "PackResource"("packId", "resourceId");

-- CreateIndex
CREATE INDEX "PackPack_parentPackId_idx" ON "PackPack"("parentPackId");

-- CreateIndex
CREATE INDEX "PackPack_childPackId_idx" ON "PackPack"("childPackId");

-- CreateIndex
CREATE UNIQUE INDEX "PackPack_parentPackId_childPackId_key" ON "PackPack"("parentPackId", "childPackId");

-- AddForeignKey
ALTER TABLE "Pack" ADD CONSTRAINT "Pack_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackCatalogItem" ADD CONSTRAINT "PackCatalogItem_packId_fkey" FOREIGN KEY ("packId") REFERENCES "Pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackCatalogItem" ADD CONSTRAINT "PackCatalogItem_catalogItemId_fkey" FOREIGN KEY ("catalogItemId") REFERENCES "CatalogItem"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackResource" ADD CONSTRAINT "PackResource_packId_fkey" FOREIGN KEY ("packId") REFERENCES "Pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackResource" ADD CONSTRAINT "PackResource_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackPack" ADD CONSTRAINT "PackPack_parentPackId_fkey" FOREIGN KEY ("parentPackId") REFERENCES "Pack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PackPack" ADD CONSTRAINT "PackPack_childPackId_fkey" FOREIGN KEY ("childPackId") REFERENCES "Pack"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
