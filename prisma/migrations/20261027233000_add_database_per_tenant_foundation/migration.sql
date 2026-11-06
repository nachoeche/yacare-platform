CREATE TYPE "TenantStorageMode" AS ENUM ('SHARED_DATABASE', 'DEDICATED_DATABASE');
CREATE TYPE "TenantConnectionStatus" AS ENUM ('PROVISIONING', 'ACTIVE', 'MIGRATION_REQUIRED', 'SUSPENDED', 'ARCHIVED', 'ERROR');
CREATE TYPE "TenantMigrationStatus" AS ENUM ('CURRENT', 'PENDING', 'RUNNING', 'FAILED');
CREATE TYPE "SubscriptionStatus" AS ENUM ('TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED');

CREATE TABLE "TenantConnection" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "mode" "TenantStorageMode" NOT NULL DEFAULT 'SHARED_DATABASE',
    "status" "TenantConnectionStatus" NOT NULL DEFAULT 'ACTIVE',
    "provider" TEXT NOT NULL DEFAULT 'postgresql',
    "host" TEXT,
    "port" INTEGER,
    "databaseName" TEXT,
    "secretRef" TEXT,
    "sslMode" TEXT,
    "schemaVersion" TEXT NOT NULL DEFAULT 'shared-v1',
    "migrationStatus" "TenantMigrationStatus" NOT NULL DEFAULT 'CURRENT',
    "lastMigrationAt" TIMESTAMP(3),
    "lastHealthCheckAt" TIMESTAMP(3),
    "lastHealthCheckOk" BOOLEAN,
    "lastBackupAt" TIMESTAMP(3),
    "lastRestoreAt" TIMESTAMP(3),
    "credentialsRotatedAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TenantConnection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "planKey" TEXT NOT NULL DEFAULT 'starter',
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'TRIAL',
    "startsAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endsAt" TIMESTAMP(3),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CompanyModule" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyModule_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "TenantConnection_companyId_key" ON "TenantConnection"("companyId");
CREATE INDEX "TenantConnection_status_idx" ON "TenantConnection"("status");
CREATE INDEX "TenantConnection_mode_idx" ON "TenantConnection"("mode");
CREATE INDEX "TenantConnection_migrationStatus_idx" ON "TenantConnection"("migrationStatus");
ALTER TABLE "TenantConnection" ADD CONSTRAINT "TenantConnection_secretRef_no_plaintext_url"
CHECK ("secretRef" IS NULL OR ("secretRef" NOT LIKE 'postgres://%' AND "secretRef" NOT LIKE 'postgresql://%'));

CREATE UNIQUE INDEX "Subscription_companyId_key" ON "Subscription"("companyId");
CREATE INDEX "Subscription_status_idx" ON "Subscription"("status");
CREATE INDEX "Subscription_planKey_idx" ON "Subscription"("planKey");

CREATE UNIQUE INDEX "CompanyModule_companyId_key_key" ON "CompanyModule"("companyId", "key");
CREATE INDEX "CompanyModule_companyId_enabled_idx" ON "CompanyModule"("companyId", "enabled");

ALTER TABLE "TenantConnection" ADD CONSTRAINT "TenantConnection_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CompanyModule" ADD CONSTRAINT "CompanyModule_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill every existing company into the control-plane registry. The generated
-- identifiers are opaque text values; Prisma does not require CUID format for reads.
INSERT INTO "TenantConnection" (
    "id", "companyId", "mode", "status", "provider", "schemaVersion",
    "migrationStatus", "createdAt", "updatedAt"
)
SELECT
    'tc_' || md5(c."id" || clock_timestamp()::text || random()::text),
    c."id",
    'SHARED_DATABASE'::"TenantStorageMode",
    'ACTIVE'::"TenantConnectionStatus",
    'postgresql',
    'shared-v1',
    'CURRENT'::"TenantMigrationStatus",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Company" c
ON CONFLICT ("companyId") DO NOTHING;

INSERT INTO "Subscription" (
    "id", "companyId", "planKey", "status", "startsAt", "createdAt", "updatedAt"
)
SELECT
    'sub_' || md5(c."id" || clock_timestamp()::text || random()::text),
    c."id",
    'starter',
    'TRIAL'::"SubscriptionStatus",
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "Company" c
ON CONFLICT ("companyId") DO NOTHING;
