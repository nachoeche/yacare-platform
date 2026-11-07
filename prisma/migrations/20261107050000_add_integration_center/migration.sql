-- P3.43: integration metadata only, no raw secrets.
CREATE TYPE "IntegrationStatus" AS ENUM ('PENDING', 'CONNECTED', 'ERROR', 'DISABLED');
CREATE TABLE "Integration" (
 "id" TEXT NOT NULL,
 "companyId" TEXT NOT NULL,
 "provider" TEXT NOT NULL,
 "status" "IntegrationStatus" NOT NULL DEFAULT 'PENDING',
 "config" JSONB NOT NULL DEFAULT '{}'::jsonb,
 "secretRef" TEXT,
 "lastSyncAt" TIMESTAMP(3),
 "lastError" TEXT,
 "metadata" JSONB NOT NULL DEFAULT '{}'::jsonb,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Integration_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Integration_companyId_provider_key" ON "Integration"("companyId","provider");
CREATE INDEX "Integration_companyId_status_idx" ON "Integration"("companyId","status");
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
