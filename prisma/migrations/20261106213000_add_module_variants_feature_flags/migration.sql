CREATE TYPE "FeatureFlagScope" AS ENUM ('COMPANY', 'ROLE', 'USER');

CREATE TABLE "ModuleVariant" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "moduleKey" TEXT NOT NULL,
    "slotKey" TEXT NOT NULL,
    "variantKey" TEXT NOT NULL,
    "config" JSONB,
    "configVersion" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ModuleVariant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FeatureFlag" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "scope" "FeatureFlagScope" NOT NULL DEFAULT 'COMPANY',
    "subjectId" TEXT NOT NULL DEFAULT '',
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "config" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ModuleVariant_companyId_slotKey_key" ON "ModuleVariant"("companyId", "slotKey");
CREATE INDEX "ModuleVariant_companyId_moduleKey_idx" ON "ModuleVariant"("companyId", "moduleKey");
CREATE INDEX "ModuleVariant_moduleKey_variantKey_idx" ON "ModuleVariant"("moduleKey", "variantKey");

CREATE UNIQUE INDEX "FeatureFlag_companyId_key_scope_subjectId_key" ON "FeatureFlag"("companyId", "key", "scope", "subjectId");
CREATE INDEX "FeatureFlag_companyId_key_idx" ON "FeatureFlag"("companyId", "key");
CREATE INDEX "FeatureFlag_companyId_scope_subjectId_idx" ON "FeatureFlag"("companyId", "scope", "subjectId");

ALTER TABLE "ModuleVariant" ADD CONSTRAINT "ModuleVariant_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FeatureFlag" ADD CONSTRAINT "FeatureFlag_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
