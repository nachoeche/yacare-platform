# P3.44 - Credential / Secret Vault

## Scope

- Enterprise scoped credentials per `Integration.companyId/provider` using preexisting nullable `secretRef`.
- UI create/replace/rotate/revoke, no reveal endpoint or browser retrieval.
- Dedicated `integrations.secrets.manage` permission (sensitive). Provision script grants it to existing OWNER roles only, not ADMIN/MEMBER.
- Authenticated same-origin mutation route, CompanyModule/provider entitlement check, no-store responses, no raw secret in responses or AuditLog.
- AES-256-GCM encrypted file backend outside the Yacare DB, using a 256-bit environment key, random 96-bit IV, tenant+provider associated authenticated data, randomized references.

## Local setup

1. `SECRET_VAULT_PROVIDER=encrypted-file`
2. `SECRET_VAULT_DIR` = absolute dedicated directory OUTSIDE the repository and `public/`, with restrictive filesystem ACLs (0700 POSIX). Persistent across restarts.
3. `SECRET_VAULT_MASTER_KEY` = 32 cryptographically random bytes encoded as hex (64 characters) or base64; NEVER commit this value. Generate using `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
4. Run `npm run secret-vault:provision` with DATABASE_URL available.
5. `npm run secret-vault:check`; `npx tsc --noEmit`; build and RBAC/audit checks. Verify another role receives 403.

**Production restriction:** filesystem is blocked by default when NODE_ENV=production. Explicit `SECRET_VAULT_ALLOW_FILE_PRODUCTION=true` only for a secured single-instance/private persistent volume with backup and protected host access; this **is not a production-grade KMS-managed vault**. Multi-instance/cloud deployment should introduce a managed SecretStore (e.g. AWS Secrets Manager/Azure Key Vault/HashiCorp Vault) before go-live. Do not turn on this opt-in without infra/security review. Provider selection is environment-based and fails closed if unset.

## Security/operational details

- No PostgreSQL column/migration added; existing `Integration.secretRef` and JSON metadata are reused. No values in `config` or logs.
- Rotation writes a fresh encrypted file then atomically commits new ref plus AuditLog in one DB transaction. On transaction failure attempts to remove new file. Old encrypted file is deleted after commit; failed cleanup can leave a stale encrypted artifact for secure operator reconciliation.
- Revocation clears `secretRef` inside a DB transaction with audit, then deletes the encrypted file; failed deletion must be addressed by operational cleanup and storage backups must have retention policies.
- App never returns secretRef; `listIntegrations` returns only a boolean indicating credential presence. No UI reveal operation. Connectors may call server-only `getIntegrationSecretForConnector` after their own authorization gates, never from API/UI.
- Protect master key in environment/secret manager. Rotating the master encryption key requires migrating ciphertexts; changing it directly makes existing records unreadable. Back up encrypted files separately and securely.
- Restrict backup readers, deployment operators, directory permissions, request-body logging, error trackers and TLS termination. Browser input is visible during entry only, not afterwards.
- No service connections are implemented as part of this module: PENDING remains PENDING. Secret rotation does not validate vendor tokens.

## Tests to execute manually

1. OWNER can upload a test dummy secret, refresh: masked and not retrievable. Verify database only contains `vault:v1:<random UUID>`.
2. Rotate secret; verify DB ref changes and old encrypted file is removed.
3. Revoke; `secretRef` becomes NULL. Verify a repeat revoke returns no secret.
4. Check `AuditLog` actions contain only provider and operation labels, not secret values or references.
5. Verify MEMBER and ADMIN without newly granted permission receive 403 on PUT/DELETE; disabled CompanyModule blocks even OWNER.
6. Test two companies using the same provider do not share a secret. `getSecretStore().get` with wrong company fails authentication.
7. Set bad/missing master key or directory: operation fails closed without leaking value. Check that logs/trace collector do not capture request bodies.
8. Test backup/restore and orphan cleanup procedure before deployment.
