import ExcelJS from "exceljs";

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
    normalized = raw.lastIndexOf(",") > raw.lastIndexOf(".")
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

const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const MAX_ROWS = 10000;
const MAX_COLUMNS = 200;

function cellValue(value: ExcelJS.CellValue): unknown {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value;
  if (typeof value !== "object") return value;
  if ("result" in value) return cellValue(value.result as ExcelJS.CellValue);
  if ("richText" in value) return value.richText.map((part) => part.text).join("");
  if ("text" in value) return value.text;
  return "";
}

function parseCsv(text: string): unknown[][] {
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const separator = (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: unknown[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  text = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { value += '"'; i++; }
      else quoted = !quoted;
    } else if (char === separator && !quoted) {
      row.push(value); value = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(value); rows.push(row);
      if (rows.length > MAX_ROWS + 50) throw new Error("El archivo supera el límite de filas.");
      row = []; value = "";
    } else value += char;
  }
  if (quoted) throw new Error("El CSV contiene comillas sin cerrar.");
  if (row.length || value) { row.push(value); rows.push(row); }
  return rows;
}

export async function readImportSheet(options: {
  file: File;
  preferredSheetNames: string[];
  requiredHeaderGroups: string[][];
  missingHeaderMessage: string;
}) {
  if (options.file.size > MAX_IMPORT_BYTES) {
    throw new Error("El archivo supera el límite de 10 MB.");
  }
  const extension = options.file.name.split(".").pop()?.toLowerCase();
  let matrix: unknown[][];
  if (extension === "csv") {
    matrix = parseCsv(await options.file.text());
  } else if (extension === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    // ExcelJS runs in the browser through its package browser entry point.
    const bytes = await options.file.arrayBuffer();
    await workbook.xlsx.load(bytes as Parameters<typeof workbook.xlsx.load>[0]);
    const preferred = options.preferredSheetNames.map(normalizeImportHeader);
    const sheet = workbook.worksheets.find((ws) => preferred.includes(normalizeImportHeader(ws.name)))
      ?? workbook.worksheets[0];
    if (!sheet) throw new Error("El archivo no contiene ninguna hoja para procesar.");
    if (sheet.rowCount > MAX_ROWS + 50 || sheet.columnCount > MAX_COLUMNS) {
      throw new Error("El archivo excede los límites de filas o columnas.");
    }
    matrix = [];
    for (let index = 1; index <= sheet.rowCount; index++) {
      const row = sheet.getRow(index);
      const cells: unknown[] = [];
      for (let col = 1; col <= Math.min(sheet.columnCount, MAX_COLUMNS); col++) {
        cells.push(cellValue(row.getCell(col).value));
      }
      matrix.push(cells);
    }
  } else {
    throw new Error("El archivo debe tener formato .xlsx o .csv.");
  }
  if (matrix.length > MAX_ROWS + 50 || matrix.some((row) => row.length > MAX_COLUMNS)) {
    throw new Error("El archivo excede los límites de filas o columnas.");
  }
  const headerRowIndex = matrix.findIndex((row) => {
    const cells = row.map(normalizeImportHeader);
    return options.requiredHeaderGroups.every((aliases) =>
      aliases.some((alias) => cells.includes(normalizeImportHeader(alias)))
    );
  });
  if (headerRowIndex === -1) throw new Error(options.missingHeaderMessage);
  const headers = (matrix[headerRowIndex] ?? []).map((value) => normalizeImportText(value));
  const used = new Map<string, number>();
  const keys = headers.map((header) => {
    const occurrences = used.get(header) ?? 0;
    used.set(header, occurrences + 1);
    return occurrences ? `${header}_${occurrences}` : header;
  });
  const rows: ImportRawRow[] = [];
  for (const values of matrix.slice(headerRowIndex + 1)) {
    if (values.every((value) => normalizeImportText(value) === "")) continue;
    const record: ImportRawRow = {};
    keys.forEach((key, index) => { if (key) record[key] = values[index] ?? ""; });
    rows.push(record);
    if (rows.length > MAX_ROWS) throw new Error("El archivo supera el límite de 10.000 registros.");
  }
  return { rows, headerRowIndex };
}
