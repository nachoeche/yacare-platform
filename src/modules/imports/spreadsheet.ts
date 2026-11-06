import * as XLSX from "xlsx";

export type ImportRawRow = Record<string, unknown>;

export function normalizeImportText(value: unknown) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export function normalizeImportHeader(value: unknown) {
  return normalizeImportText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeImportBoolean(value: unknown) {
  const normalized = normalizeImportText(value)
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return ["SI", "TRUE", "1", "YES", "ACTIVO"].includes(normalized);
}

export function normalizeImportNumber(value: unknown) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return value;

  const raw = String(value).trim().replace(/\s/g, "");
  if (!raw) return null;

  let normalized = raw;
  const hasComma = raw.includes(",");
  const hasDot = raw.includes(".");

  if (hasComma && hasDot) {
    normalized =
      raw.lastIndexOf(",") > raw.lastIndexOf(".")
        ? raw.replace(/\./g, "").replace(",", ".")
        : raw.replace(/,/g, "");
  } else if (hasComma) {
    normalized = raw.replace(",", ".");
  }

  const number = Number(normalized);
  return Number.isNaN(number) ? null : number;
}

export function getImportValue(row: ImportRawRow, aliases: string[]) {
  const entry = Object.entries(row).find(([key]) =>
    aliases.includes(normalizeImportHeader(key))
  );
  return entry?.[1] ?? "";
}

export async function readImportSheet(options: {
  file: File;
  preferredSheetNames: string[];
  requiredHeaderGroups: string[][];
  missingHeaderMessage: string;
}) {
  const buffer = await options.file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const preferred = options.preferredSheetNames.map(normalizeImportHeader);
  const sheetName =
    workbook.SheetNames.find((name) => preferred.includes(normalizeImportHeader(name))) ??
    workbook.SheetNames[0];

  if (!sheetName) throw new Error("El archivo no contiene ninguna hoja para procesar.");

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error("No se pudo leer la hoja de importación.");

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: true,
  });

  const headerRowIndex = matrix.findIndex((row) => {
    const cells = row.map(normalizeImportHeader);
    return options.requiredHeaderGroups.every((aliases) =>
      aliases.some((alias) => cells.includes(normalizeImportHeader(alias)))
    );
  });

  if (headerRowIndex === -1) throw new Error(options.missingHeaderMessage);

  const rows = XLSX.utils.sheet_to_json<ImportRawRow>(sheet, {
    range: headerRowIndex,
    defval: "",
    blankrows: false,
  });

  return { rows, headerRowIndex };
}
