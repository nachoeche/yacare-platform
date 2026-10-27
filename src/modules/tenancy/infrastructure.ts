/**
 * Infrastructure boundary for provider-specific tenant lifecycle operations.
 *
 * Yacaré intentionally does not shell out to pg_dump/pg_restore from business
 * code. Cloud/database-specific implementations can implement this contract in
 * workers or deployment tooling while the application keeps a stable API.
 */
export interface TenantInfrastructureProvider {
  provision(input: {
    companyId: string;
    databaseName: string;
  }): Promise<{ secretRef: string; host?: string; port?: number }>;

  migrate(input: {
    companyId: string;
    targetSchemaVersion: string;
  }): Promise<void>;

  backup(input: { companyId: string }): Promise<{ backupRef: string }>;

  restore(input: {
    companyId: string;
    backupRef: string;
  }): Promise<void>;

  rotateCredentials(input: {
    companyId: string;
  }): Promise<{ secretRef: string }>;

  archive(input: { companyId: string }): Promise<void>;
}
