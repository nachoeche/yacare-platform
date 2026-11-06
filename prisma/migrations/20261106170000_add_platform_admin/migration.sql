CREATE TYPE "PlatformRole" AS ENUM ('USER', 'PLATFORM_ADMIN');

ALTER TABLE "user"
ADD COLUMN "platformRole" "PlatformRole" NOT NULL DEFAULT 'USER';

CREATE INDEX "user_platformRole_idx" ON "user"("platformRole");
