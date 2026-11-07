import "server-only";
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { mkdir, open, readFile, rm, lstat } from "node:fs/promises";
import { join, isAbsolute, resolve, relative, sep } from "node:path";

/** External encrypted file store for single-host deployments. Never put it inside the repository or public/. */
export interface SecretStore {
  put(scope: { companyId: string; provider: string }, secret: string): Promise<string>;
  /** Server-only connector access. Never call from API/UI responses. */
  get(ref: string, scope: { companyId: string; provider: string }): Promise<string>;
  delete(ref: string, scope: { companyId: string; provider: string }): Promise<void>;
}

function readKey(): Buffer {
  const value = process.env.SECRET_VAULT_MASTER_KEY ?? "";
  const key = /^[a-f0-9]{64}$/i.test(value) ? Buffer.from(value, "hex") : Buffer.from(value, "base64");
  if (key.length !== 32) throw new Error("SECRET_VAULT_MASTER_KEY debe contener 32 bytes aleatorios (hex/base64).");
  return key;
}

function rootDirectory(): string {
  const dir = process.env.SECRET_VAULT_DIR ?? "";
  // This external directory is configured at runtime, outside the application bundle.
  // Turbopack should not trace its contents or the repository as build dependencies.
  const relativeToRepo = relative(
    resolve(/* turbopackIgnore: true */ process.cwd()),
    resolve(/* turbopackIgnore: true */ dir),
  );
  if (!dir || !isAbsolute(dir) || relativeToRepo === "" || (!relativeToRepo.startsWith(".." + sep) && relativeToRepo !== ".." && !isAbsolute(relativeToRepo))) {
    throw new Error("SECRET_VAULT_DIR debe ser absoluto y estar fuera del repositorio.");
  }
  return dir;
}

function validateRef(ref: string): string {
  if (!/^vault:v1:[a-f0-9-]{36}$/i.test(ref)) throw new Error("Referencia de credencial inválida.");
  return ref.slice("vault:v1:".length);
}

class EncryptedFileStore implements SecretStore {
  private async dir() {
    const dir = rootDirectory();
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const st = await lstat(dir);
    if (!st.isDirectory() || st.isSymbolicLink() || (process.platform !== "win32" && (st.mode & 0o077))) {
      throw new Error("El directorio del vault debe ser privado (0700) y no un enlace simbólico.");
    }
    return dir;
  }

  async put(scope: { companyId: string; provider: string }, secret: string): Promise<string> {
    const dir = await this.dir();
    const ref = `vault:v1:${randomUUID()}`;
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", readKey(), iv);
    cipher.setAAD(Buffer.from(JSON.stringify(scope)));
    const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
    const record = JSON.stringify({ version: 1, companyId: scope.companyId, provider: scope.provider, iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), ciphertext: ciphertext.toString("base64") });
    const filename = join(dir, validateRef(ref) + ".enc");
    const handle = await open(filename, "wx", 0o600);
    try {
      await handle.writeFile(record, { encoding: "utf8" });
      await handle.sync();
    } finally {
      await handle.close();
    }
    return ref;
  }

  async get(ref: string, scope: { companyId: string; provider: string }): Promise<string> {
    const file = join(await this.dir(), validateRef(ref) + ".enc");
    const stat = await lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error("Credencial inaccesible.");
    const data = JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
    if (data.version !== 1 || data.companyId !== scope.companyId || data.provider !== scope.provider) throw new Error("Referencia fuera del alcance autorizado.");
    const decipher = createDecipheriv("aes-256-gcm", readKey(), Buffer.from(String(data.iv), "base64"));
    decipher.setAAD(Buffer.from(JSON.stringify(scope)));
    decipher.setAuthTag(Buffer.from(String(data.tag), "base64"));
    return Buffer.concat([decipher.update(Buffer.from(String(data.ciphertext), "base64")), decipher.final()]).toString("utf8");
  }

  async delete(ref: string, scope: { companyId: string; provider: string }): Promise<void> {
    // Verify ownership and authenticity before deleting; no value is sent to the caller.
    await this.get(ref, scope);
    await rm(join(await this.dir(), validateRef(ref) + ".enc"));
  }
}

export function getSecretStore(): SecretStore {
  const backend = process.env.SECRET_VAULT_PROVIDER ?? "disabled";
  if (backend !== "encrypted-file") throw new Error("Secret Vault no está configurado: seleccioná un proveedor de almacenamiento.");
  // Filesystem backend is intended for development / secured single-instance deployments.
  if (process.env.NODE_ENV === "production" && process.env.SECRET_VAULT_ALLOW_FILE_PRODUCTION !== "true") {
    throw new Error("El vault de archivos no está autorizado en producción sin opt-in explícito.");
  }
  readKey();
  rootDirectory();
  return new EncryptedFileStore();
}
