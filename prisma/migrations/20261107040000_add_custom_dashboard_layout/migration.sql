CREATE TABLE "DashboardLayoutPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "widgets" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DashboardLayoutPreference_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "DashboardLayoutPreference_userId_companyId_key" ON "DashboardLayoutPreference"("userId","companyId");
CREATE INDEX "DashboardLayoutPreference_companyId_idx" ON "DashboardLayoutPreference"("companyId");
ALTER TABLE "DashboardLayoutPreference" ADD CONSTRAINT "DashboardLayoutPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DashboardLayoutPreference" ADD CONSTRAINT "DashboardLayoutPreference_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
