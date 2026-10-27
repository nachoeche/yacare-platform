# Database per tenant foundation

Yacaré is moving toward a control-plane + tenant-database architecture without duplicating business code.

## Target boundary

```text
Control Database
├── User / Better Auth
├── Company / CompanyUser
├── Role / Permission / CompanyUserRole
├── TenantConnection
├── Subscription
├── CompanyModule
└── Audit/control metadata
        ↓
   getTenantDb(context)
        ↓
Tenant Database
├── Clients
├── Catalog
├── Resources
├── Packs
├── Quotes
├── Operations
├── Stock
├── Logistics
└── Finance
```

## Phase 1 — foundation (current)

All existing business data remains in the shared PostgreSQL database. Every company receives a `TenantConnection` with `SHARED_DATABASE` mode. Business modules can start adopting `getTenantDb(context)` without changing their domain behavior.

`getTenantDb` is the only layer allowed to resolve a tenant database credential. Business modules must never receive or construct PostgreSQL URLs.

## Dedicated databases

A dedicated tenant uses `DEDICATED_DATABASE` and a `secretRef`, for example:

```text
env:TENANT_KAIROS_DATABASE_URL
```

The database URL itself is not stored in the control database. The first secret provider is environment-backed; the interface is intentionally small so it can later be replaced by AWS Secrets Manager, GCP Secret Manager, Azure Key Vault, Vault, etc.

During the transition, a dedicated database is expected to be schema-compatible with the generated Yacaré Prisma client. A later migration will split a tenant-only Prisma schema once business tables are physically moved.

## Pooling and client cache

Dedicated databases use one Prisma client / PostgreSQL pool per active tenant process. Clients are cached with TTL and LRU-style eviction controls:

```text
TENANT_DB_POOL_MAX
TENANT_DB_POOL_IDLE_TIMEOUT_MS
TENANT_DB_CACHE_TTL_MS
TENANT_DB_CACHE_MAX
```

For large numbers of tenants, production infrastructure should use an external pooler (for example PgBouncer or a managed equivalent) and conservative per-process pool limits.

## Tenant migrations

`TenantConnection` tracks:

- `schemaVersion`;
- `migrationStatus`;
- `lastMigrationAt`.

Migration execution belongs to infrastructure/deployment tooling, not request handlers. The `TenantInfrastructureProvider` contract reserves this boundary.

Recommended rollout:

1. mark tenant `PENDING`;
2. backup tenant;
3. mark `RUNNING`;
4. run migration tooling;
5. health check;
6. mark `CURRENT` + new `schemaVersion`;
7. on failure mark `FAILED` and block the tenant until resolved.

## New company provisioning

Creating a company now also creates:

- `TenantConnection` in `SHARED_DATABASE` mode;
- starter `Subscription` row.

Later the provisioning workflow can asynchronously create a dedicated PostgreSQL database and switch the registry only after migration + health checks succeed.

## Backup / restore

Backup and restore are provider/infrastructure operations. Application code records lifecycle metadata (`lastBackupAt`, `lastRestoreAt`) but must not run arbitrary shell commands from web requests.

A restore should leave the tenant in `MIGRATION_REQUIRED` / `PENDING` until schema compatibility and health checks pass.

## Credential rotation

Credentials are referenced indirectly through `secretRef`. Rotation updates the external secret first, updates/rotates the reference if required, invalidates the cached Prisma client and records `credentialsRotatedAt`.

## Archive / deletion

Archiving a tenant sets its connection status to `ARCHIVED`, invalidates its cached client and prevents new database access. Physical deletion should be a separate, explicit retention-policy workflow with backup and audit requirements.

## Observability

The registry tracks health-check timestamps/results and migration state. Production observability should add metrics/logs for:

- connection acquisition latency;
- pool saturation;
- tenant DB errors;
- migration failures;
- backup age;
- schema-version drift;
- cache size/evictions.

Never log database passwords or resolved connection strings.
