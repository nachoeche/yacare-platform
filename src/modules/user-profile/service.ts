import { prisma } from "@/lib/prisma";
import { recordAuditLog } from "@/modules/audit/service";
import { AUDIT_ACTIONS } from "@/modules/audit/events";
import { deletePrivateFile, readPrivateFile, storePrivateFile } from "@/modules/documents/storage";

const locales = ["es-AR", "en-US", "pt-BR"] as const;
const dateFormats = ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] as const;
const themes = ["system", "light", "dark"] as const;
const AVATAR_PREFIX = "private-avatar:";
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export async function getUserProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, firstName: true, lastName: true, email: true, emailVerified: true, image: true, preference: true },
  });
  if (!user) throw new Error("Usuario no encontrado.");
  return {
    id: user.id, name: user.name, firstName: user.firstName ?? user.name, lastName: user.lastName ?? "",
    email: user.email, emailVerified: user.emailVerified,
    hasAvatar: Boolean(user.image?.startsWith(AVATAR_PREFIX)),
    preferences: {
      locale: user.preference?.locale ?? "es-AR",
      dateFormat: user.preference?.dateFormat ?? "DD/MM/YYYY",
      timeZone: user.preference?.timeZone ?? "America/Argentina/Buenos_Aires",
      theme: user.preference?.theme ?? "system",
    },
  };
}

export async function updateUserProfile(userId: string, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Datos de perfil inválidos.");
  const body = input as Record<string, unknown>;
  const allowed = new Set(["firstName", "lastName", "preferences"]);
  if (Object.keys(body).some((key) => !allowed.has(key))) throw new Error("El perfil no permite modificar ese campo. El email requiere verificación.");
  const firstName = body.firstName;
  const lastName = body.lastName;
  if (typeof firstName !== "string" || typeof lastName !== "string") throw new Error("Ingresá nombre y apellido.");
  const first = firstName.trim();
  const last = lastName.trim();
  if (!first || first.length > 80 || last.length > 80) throw new Error("Nombre o apellido inválido.");
  const prefs = body.preferences;
  if (!prefs || typeof prefs !== "object" || Array.isArray(prefs)) throw new Error("Preferencias inválidas.");
  const p = prefs as Record<string, unknown>;
  if (Object.keys(p).some((key) => !["locale", "dateFormat", "timeZone", "theme"].includes(key))) throw new Error("Preferencia desconocida.");
  if (!locales.includes(p.locale as typeof locales[number])) throw new Error("Idioma inválido.");
  if (!dateFormats.includes(p.dateFormat as typeof dateFormats[number])) throw new Error("Formato de fecha inválido.");
  if (!themes.includes(p.theme as typeof themes[number])) throw new Error("Tema inválido.");
  if (typeof p.timeZone !== "string" || p.timeZone.length > 100) throw new Error("Zona horaria inválida.");
  try { new Intl.DateTimeFormat("en-US", { timeZone: p.timeZone }); }
  catch { throw new Error("Zona horaria inválida."); }
  await prisma.$transaction(async (tx) => {
    const before = await tx.user.findUnique({ where: { id: userId }, select: { name: true, firstName: true, lastName: true, activeCompanyId: true } });
    if (!before) throw new Error("Usuario no encontrado.");
    await tx.user.update({ where: { id: userId }, data: { name: [first, last].filter(Boolean).join(" "), firstName: first, lastName: last } });
    if (typeof p.timeZone !== "string") {
  throw new Error("Zona horaria inválida.");
}

const timeZone: string = p.timeZone;

await tx.userPreference.upsert({
    where: { userId },
    create: {
      userId,
      locale: p.locale as string,
      dateFormat: p.dateFormat as string,
      timeZone,
      theme: p.theme as string,
    },
    update: {
      locale: p.locale as string,
      dateFormat: p.dateFormat as string,
      timeZone,
      theme: p.theme as string,
    },
  });
    await recordAuditLog({ db: tx, companyId: before.activeCompanyId, userId, action: AUDIT_ACTIONS.USER_PROFILE_CHANGE, entityType: "User", entityId: userId, before: { name: before.name }, after: { name: [first, last].filter(Boolean).join(" "), preferencesChanged: true } });
  });
  return getUserProfile(userId);
}

function assertAvatarSignature(mimeType: string, bytes: Buffer) {
  const png = bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const webp = bytes.length >= 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  if (!((mimeType === "image/png" && png) || (mimeType === "image/jpeg" && jpg) || (mimeType === "image/webp" && webp))) {
    throw new Error("El avatar debe ser un PNG, JPG o WebP válido.");
  }
}

export async function saveUserAvatar(userId: string, file: File | null) {
  if (file && (file.size === 0 || file.size > MAX_AVATAR_BYTES)) throw new Error("El avatar debe pesar entre 1 byte y 2 MB.");
  if (file) assertAvatarSignature(file.type, Buffer.from(await file.arrayBuffer()));
  const stored = file ? await storePrivateFile(`user-${userId}`, file) : null;
  let oldImage: string | null;
  try {
    oldImage = await prisma.$transaction(async (tx) => {
      const before = await tx.user.findUnique({ where: { id: userId }, select: { image: true, activeCompanyId: true } });
      if (!before) throw new Error("Usuario no encontrado.");
      await tx.user.update({ where: { id: userId }, data: { image: stored ? `${AVATAR_PREFIX}${stored.storageKey}` : null } });
      await recordAuditLog({ db: tx, companyId: before.activeCompanyId, userId, action: AUDIT_ACTIONS.USER_AVATAR_CHANGE, entityType: "User", entityId: userId, metadata: { operation: file ? "upload" : "remove" } });
      return before.image;
    });
  } catch (error) {
    if (stored) await deletePrivateFile(stored.storageKey);
    throw error;
  }
  if (oldImage?.startsWith(AVATAR_PREFIX)) {
    // Preserve any old blob if deletion fails; it is no longer reachable through the authenticated avatar endpoint.
    await deletePrivateFile(oldImage.slice(AVATAR_PREFIX.length)).catch(() => {});
  }
  return { hasAvatar: Boolean(file) };
}

export async function getUserAvatar(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { image: true } });
  if (!user?.image?.startsWith(AVATAR_PREFIX)) return null;
  const key = user.image.slice(AVATAR_PREFIX.length);
  if (!key.startsWith(`user-${userId}/`)) return null;
  const bytes = await readPrivateFile(key);
  const png = bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpg = bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const mimeType = png ? "image/png" : jpg ? "image/jpeg" : "image/webp";
  assertAvatarSignature(mimeType, bytes);
  return { bytes, mimeType };
}
