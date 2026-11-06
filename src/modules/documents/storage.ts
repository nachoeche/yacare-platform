import { randomUUID } from "crypto";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import os from "os";

const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024;
const BLOCKED_MIME_TYPES = new Set([
  "text/html",
  "image/svg+xml",
  "application/javascript",
  "text/javascript",
  "application/x-msdownload",
]);

function storageRoot() {
  const configured = process.env.PRIVATE_DOCUMENT_STORAGE_PATH?.trim();
  const root = path.resolve(/* turbopackIgnore: true */ configured || path.join(os.tmpdir(), "yacare-private-documents"));
  const publicRoot = path.resolve(process.cwd(), "public");
  if (root === publicRoot || root.startsWith(`${publicRoot}${path.sep}`)) {
    throw new Error("PRIVATE_DOCUMENT_STORAGE_PATH no puede apuntar dentro de /public.");
  }
  return root;
}

function absolutePath(storageKey: string) {
  const root = storageRoot();
  const target = path.resolve(root, storageKey);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    throw new Error("Storage key inválida.");
  }
  return target;
}

export function validatePrivateFile(file: File) {
  if (!file.name.trim()) throw new Error("El archivo debe tener un nombre.");
  if (file.size <= 0) throw new Error("El archivo está vacío.");
  if (file.size > MAX_DOCUMENT_SIZE) throw new Error("El archivo supera el límite de 10 MB.");
  const mimeType = file.type || "application/octet-stream";
  if (BLOCKED_MIME_TYPES.has(mimeType.toLowerCase())) {
    throw new Error("El tipo de archivo no está permitido para almacenamiento privado.");
  }
  return mimeType;
}

export async function storePrivateFile(companyId: string, file: File) {
  const mimeType = validatePrivateFile(file);
  const storageKey = `${companyId}/${new Date().getUTCFullYear()}/${randomUUID()}`;
  const target = absolutePath(storageKey);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, Buffer.from(await file.arrayBuffer()), { flag: "wx" });
  return { storageKey, mimeType, size: file.size, originalName: file.name };
}

export async function readPrivateFile(storageKey: string) {
  return readFile(absolutePath(storageKey));
}

export async function deletePrivateFile(storageKey: string) {
  try { await unlink(absolutePath(storageKey)); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
