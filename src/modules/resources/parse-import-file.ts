import * as XLSX from "xlsx";

import type {
  ResourceImportError,
  ResourceImportResult,
  ResourceImportRow,
} from "./import-types";

type RawRow = Record<string, unknown>;

function normalizeText(value: unknown) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function normalizeHeader(value: unknown) {
  return normalizeText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeBoolean(value: unknown) {
  const normalized = normalizeText(value)
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return ["SI", "TRUE", "1", "YES", "ACTIVO"].includes(normalized);
}

function normalizeNumber(value: unknown) {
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

function getValue(row: RawRow, aliases: string[]) {
  const entry = Object.entries(row).find(([key]) =>
    aliases.includes(normalizeHeader(key))
  );
  return entry?.[1] ?? "";
}

function findHeaderRow(sheet: XLSX.WorkSheet) {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: true,
  });

  return rows.findIndex((row) =>
    row.map(normalizeHeader).includes("nombre")
  );
}

export async function parseResourceImportFile(
  file: File
): Promise<ResourceImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetName =
    workbook.SheetNames.find((name) => {
      const normalized = normalizeHeader(name);
      return normalized === "recursos" || normalized === "resources";
    }) ?? workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error("El archivo no contiene ninguna hoja para procesar.");
  }

  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error("No se pudo leer la hoja de recursos.");

  const headerRowIndex = findHeaderRow(sheet);
  if (headerRowIndex === -1) {
    throw new Error('No se encontró el encabezado. El archivo debe contener la columna "Nombre".');
  }

  const rawRows = XLSX.utils.sheet_to_json<RawRow>(sheet, {
    range: headerRowIndex,
    defval: "",
    blankrows: false,
  });

  const rows: ResourceImportRow[] = [];
  const errors: ResourceImportError[] = [];
  const seenNames = new Set<string>();

  rawRows.forEach((raw, index) => {
    const rowNumber = headerRowIndex + index + 2;
    const name = normalizeText(getValue(raw, ["nombre", "name"]));
    const type = normalizeText(getValue(raw, ["tipo", "type"]));
    const unit = normalizeText(getValue(raw, ["unidad", "unit"]));
    const cost = normalizeNumber(getValue(raw, ["costo", "cost"]));
    const price = normalizeNumber(getValue(raw, ["precio", "precio de venta", "price"]));
    const capacity = normalizeNumber(getValue(raw, ["capacidad", "capacity"]));
    const capacityUnit = normalizeText(
      getValue(raw, ["unidad de capacidad", "unidad capacidad", "capacity unit"])
    );
    const totalQuantity = normalizeNumber(
      getValue(raw, ["cantidad total", "cantidad", "total quantity", "quantity"])
    );

    const policyRaw = normalizeText(
      getValue(raw, ["politica de liberacion", "política de liberación", "release policy"])
    ).toUpperCase();

    const releasePolicy =
      policyRaw === "" ? "AUTO" : policyRaw === "AUTO" || policyRaw === "MANUAL" ? policyRaw : "";

    const activeRaw = getValue(raw, ["activo", "active"]);
    const isActive = normalizeText(activeRaw) === "" ? true : normalizeBoolean(activeRaw);
    const description = normalizeText(getValue(raw, ["descripcion", "descripción", "description"]));

    if (!name) {
      errors.push({ rowNumber, field: "Nombre", message: "El nombre es obligatorio." });
    }

    const normalizedName = name.toLocaleLowerCase("es-AR");
    if (name && seenNames.has(normalizedName)) {
      errors.push({
        rowNumber,
        field: "Nombre",
        message: "El mismo recurso aparece más de una vez en el archivo.",
      });
    }
    if (name) seenNames.add(normalizedName);

    for (const [field, value] of [
      ["Costo", cost],
      ["Precio", price],
      ["Capacidad", capacity],
      ["Cantidad total", totalQuantity],
    ] as const) {
      if (value !== null && value < 0) {
        errors.push({ rowNumber, field, message: `${field} debe ser mayor o igual a 0.` });
      }
    }

    if (!releasePolicy) {
      errors.push({
        rowNumber,
        field: "Política de liberación",
        message: 'Usá "AUTO" o "MANUAL".',
      });
    }

    rows.push({
      rowNumber,
      name,
      type,
      unit,
      cost,
      price,
      capacity,
      capacityUnit,
      totalQuantity,
      releasePolicy,
      isActive,
      description,
    });
  });

  return { rows, errors };
}
