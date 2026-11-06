CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REVOKED');

ALTER TABLE "user"
ADD COLUMN "activeCompanyId" TEXT;

ALTER TABLE "CompanyUser"
ADD COLUMN "lastAccessedAt" TIMESTAMP(3);

CREATE TABLE "CompanyInvitation" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "CompanyRole" NOT NULL DEFAULT 'MEMBER',
    "tokenHash" TEXT NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "invitedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyInvitation_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CompanyInvitation_tokenHash_key"
ON "CompanyInvitation"("tokenHash");

CREATE INDEX "user_activeCompanyId_idx"
ON "user"("activeCompanyId");

CREATE INDEX "CompanyInvitation_companyId_status_idx"
ON "CompanyInvitation"("companyId", "status");

CREATE INDEX "CompanyInvitation_email_status_idx"
ON "CompanyInvitation"("email", "status");

CREATE INDEX "CompanyInvitation_invitedById_idx"
ON "CompanyInvitation"("invitedById");

ALTER TABLE "user"
ADD CONSTRAINT "user_activeCompanyId_fkey"
FOREIGN KEY ("activeCompanyId") REFERENCES "Company"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "CompanyInvitation"
ADD CONSTRAINT "CompanyInvitation_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CompanyInvitation"
ADD CONSTRAINT "CompanyInvitation_invitedById_fkey"
FOREIGN KEY ("invitedById") REFERENCES "user"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
