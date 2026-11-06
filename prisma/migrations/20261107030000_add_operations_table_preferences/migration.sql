-- User-specific operational table layout. No changes to operation lifecycle or business data.
ALTER TABLE "UserPreference" ADD COLUMN "operationsTableColumns" JSONB;
