ALTER TABLE "user" ADD COLUMN "firstName" TEXT, ADD COLUMN "lastName" TEXT;
CREATE TABLE "UserPreference" (
  "userId" TEXT NOT NULL,
  "locale" TEXT NOT NULL DEFAULT 'es-AR',
  "dateFormat" TEXT NOT NULL DEFAULT 'DD/MM/YYYY',
  "timeZone" TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
  "theme" TEXT NOT NULL DEFAULT 'system',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("userId")
);
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
