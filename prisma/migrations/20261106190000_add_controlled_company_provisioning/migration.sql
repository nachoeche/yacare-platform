CREATE TYPE "CompanyProvisioningStatus" AS ENUM ('RUNNING', 'SUCCEEDED', 'FAILED');

CREATE TABLE "CompanyProvisioning" (
  "id" TEXT NOT NULL,
  "requestKey" TEXT NOT NULL,
  "status" "CompanyProvisioningStatus" NOT NULL DEFAULT 'RUNNING',
  "actorUserId" TEXT NOT NULL,
  "companyId" TEXT,
  "companyName" TEXT NOT NULL,
  "ownerEmail" TEXT NOT NULL,
  "planKey" TEXT NOT NULL DEFAULT 'starter',
  "requestedModules" JSONB,
  "errorMessage" TEXT,
  "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "CompanyProvisioning_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CompanyProvisioning_requestKey_key" ON "CompanyProvisioning"("requestKey");
CREATE UNIQUE INDEX "CompanyProvisioning_companyId_key" ON "CompanyProvisioning"("companyId");
CREATE INDEX "CompanyProvisioning_status_createdAt_idx" ON "CompanyProvisioning"("status", "createdAt");
CREATE INDEX "CompanyProvisioning_actorUserId_createdAt_idx" ON "CompanyProvisioning"("actorUserId", "createdAt");

ALTER TABLE "CompanyProvisioning"
  ADD CONSTRAINT "CompanyProvisioning_actorUserId_fkey"
  FOREIGN KEY ("actorUserId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "CompanyProvisioning"
  ADD CONSTRAINT "CompanyProvisioning_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE SET NULL ON UPDATE CASCADE;
