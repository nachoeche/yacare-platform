import * as XLSX from "xlsx";

import {
  CatalogImportError,
  CatalogImportResult,
  CatalogImportRow,
} from "./import-types";

type RawRow = Record<string, unknown>;

function normalizeText(value: unknown) {
  if (value === null || value === undefined) {
    return "";
  }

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

  return ["SI", "TRUE", "1", "YES"].includes(normalized);
}

function normalizeNumber(value: unknown) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  if (typeof value === "number") {
    return value;
  }

  const raw = String(value)
    .trim()
    .replace(/\s/g, "");

  if (!raw) {
    return null;
  }

  let normalized = raw;

  const hasComma = raw.includes(",");
  const hasDot = raw.includes(".");

  if (hasComma && hasDot) {
    const lastComma = raw.lastIndexOf(",");
    const lastDot = raw.lastIndexOf(".");

    if (lastComma > lastDot) {
      // 1.500,25
      normalized = raw
        .replace(/\./g, "")
        .replace(",", ".");
    } else {
      // 1,500.25
      normalized = raw.replace(/,/g, "");
    }
  } else if (hasComma) {
    normalized = raw.replace(",", ".");
  }

  const number = Number(normalized);

  return Number.isNaN(number)
    ? null
    : number;
}

function getValue(
  row: RawRow,
  aliases: string[]
) {
  const entry = Object.entries(row).find(
    ([key]) =>
      aliases.includes(normalizeHeader(key))
  );

  return entry?.[1] ?? "";
}

function findHeaderRow(sheet: XLSX.WorkSheet) {
  /*
   * IMPORTANTE:
   * No usamos blankrows: false acá.
   *
   * Necesitamos conservar las posiciones reales de las filas
   * porque luego usamos el índice encontrado como `range`.
   */
  const rows = XLSX.utils.sheet_to_json<unknown[]>(
    sheet,
    {
      header: 1,
      defval: "",
      blankrows: true,
    }
  );

  return rows.findIndex((row) => {
    const normalizedCells = row.map(
      normalizeHeader
    );

    return (
      normalizedCells.includes("nombre") &&
      normalizedCells.includes("tipo")
    );
  });
}

export async function parseCatalogImportFile(
  file: File
): Promise<CatalogImportResult> {
  const buffer = await file.arrayBuffer();

  const workbook = XLSX.read(buffer, {
    type: "array",
  });

  const sheetName =
    workbook.SheetNames.find((name) => {
      const normalized =
        normalizeHeader(name);

      return (
        normalized === "catalogo" ||
        normalized === "catalog"
      );
    }) ?? workbook.SheetNames[0];

  if (!sheetName) {
    throw new Error(
      "El archivo no contiene ninguna hoja para procesar."
    );
  }

  const sheet = workbook.Sheets[sheetName];

  if (!sheet) {
    throw new Error(
      "No se pudo leer la hoja del catálogo."
    );
  }

  const headerRowIndex =
    findHeaderRow(sheet);

  if (headerRowIndex === -1) {
    throw new Error(
      'No se pudo encontrar el encabezado. El archivo debe contener las columnas "Nombre" y "Tipo".'
    );
  }

  const rawRows =
    XLSX.utils.sheet_to_json<RawRow>(
      sheet,
      {
        range: headerRowIndex,
        defval: "",
        blankrows: false,
      }
    );

  const rows: CatalogImportRow[] = [];
  const errors: CatalogImportError[] = [];

  rawRows.forEach((raw, index) => {
    const rowNumber =
      headerRowIndex + index + 2;

    const name = normalizeText(
      getValue(raw, ["nombre"])
    );

    const typeRaw = normalizeText(
      getValue(raw, ["tipo"])
    ).toUpperCase();

    const type =
      typeRaw === "PRODUCT" ||
      typeRaw === "SERVICE"
        ? typeRaw
        : "";

    const operationalTypeRaw = normalizeText(
      getValue(raw, [
        "comportamiento operativo",
        "comportamiento",
        "operational type",
        "operational behavior",
      ])
    ).toUpperCase();

    const operationalType =
      operationalTypeRaw === "CONSUMABLE" ||
      operationalTypeRaw === "RETURNABLE" ||
      operationalTypeRaw === "NON_STOCK"
        ? operationalTypeRaw
        : "";

    const category = normalizeText(
      getValue(raw, [
        "categoria",
        "category",
      ])
    );

    const sku = normalizeText(
      getValue(raw, ["sku"])
    );

    const unit = normalizeText(
      getValue(raw, [
        "unidad",
        "unit",
      ])
    );

    const cost = normalizeNumber(
      getValue(raw, [
        "costo",
        "cost",
      ])
    );

    const price = normalizeNumber(
      getValue(raw, [
        "precio de venta",
        "precio",
        "sale price",
      ])
    );

    const trackStock = normalizeBoolean(
      getValue(raw, [
        "controla stock",
        "controlar stock",
        "track stock",
      ])
    );

    const initialStock = normalizeNumber(
      getValue(raw, [
        "stock inicial",
        "initial stock",
      ])
    );

    const activeRaw = getValue(raw, [
      "activo",
      "active",
    ]);

    const isActive =
      normalizeText(activeRaw) === ""
        ? true
        : normalizeBoolean(activeRaw);

    const description = normalizeText(
      getValue(raw, [
        "descripcion",
        "description",
      ])
    );

    const isEmptyRow =
      !name &&
      !typeRaw &&
      !category &&
      !sku &&
      !unit &&
      cost === null &&
      price === null &&
      initialStock === null &&
      !description;

    if (isEmptyRow) {
      return;
    }

    if (!name) {
      errors.push({
        rowNumber,
        field: "Nombre",
        message:
          "El nombre es obligatorio.",
      });
    }

    if (!type) {
      errors.push({
        rowNumber,
        field: "Tipo",
        message:
          "El tipo debe ser PRODUCT o SERVICE.",
      });
    }

    if (operationalTypeRaw && !operationalType) {
      errors.push({
        rowNumber,
        field: "Comportamiento operativo",
        message:
          "El comportamiento debe ser CONSUMABLE, RETURNABLE o NON_STOCK.",
      });
    }

    if (type === "SERVICE" && operationalTypeRaw) {
      errors.push({
        rowNumber,
        field: "Comportamiento operativo",
        message:
          "Los servicios no utilizan comportamiento operativo de producto.",
      });
    }

    if (
      cost !== null &&
      cost < 0
    ) {
      errors.push({
        rowNumber,
        field: "Costo",
        message:
          "El costo no puede ser negativo.",
      });
    }

    if (
      price !== null &&
      price < 0
    ) {
      errors.push({
        rowNumber,
        field: "Precio de Venta",
        message:
          "El precio de venta no puede ser negativo.",
      });
    }

    if (
      initialStock !== null &&
      initialStock < 0
    ) {
      errors.push({
        rowNumber,
        field: "Stock Inicial",
        message:
          "El stock inicial no puede ser negativo.",
      });
    }

    if (
      type === "SERVICE" &&
      trackStock
    ) {
      errors.push({
        rowNumber,
        field: "Controla Stock",
        message:
          "Los servicios no pueden controlar stock.",
      });
    }

    const resolvedOperationalType =
      type === "PRODUCT"
        ? operationalType || (trackStock ? "CONSUMABLE" : "NON_STOCK")
        : "";

    rows.push({
      rowNumber,
      name,
      type,
      operationalType: resolvedOperationalType,
      category,
      sku,
      unit,
      cost,
      price,
      trackStock:
        type === "PRODUCT"
          ? resolvedOperationalType !== "NON_STOCK"
          : false,
      initialStock:
        type === "PRODUCT" &&
        resolvedOperationalType !== "NON_STOCK"
          ? initialStock
          : null,
      isActive,
      description,
    });
  });

  /*
   * Detectamos también SKU repetidos dentro
   * del mismo archivo.
   */
  const skuRows = new Map<string, number[]>();

  for (const row of rows) {
    if (!row.sku) {
      continue;
    }

    const normalizedSku =
      row.sku.toUpperCase();

    const existing =
      skuRows.get(normalizedSku) ?? [];

    existing.push(row.rowNumber);

    skuRows.set(
      normalizedSku,
      existing
    );
  }

  for (const [sku, rowNumbers] of skuRows) {
    if (rowNumbers.length <= 1) {
      continue;
    }

    for (const rowNumber of rowNumbers) {
      errors.push({
        rowNumber,
        field: "SKU",
        message: `El SKU ${sku} está repetido dentro del archivo.`,
      });
    }
  }

  if (rows.length === 0) {
    throw new Error(
      "No se encontraron filas de catálogo para procesar."
    );
  }

  return {
    rows,
    errors,
  };
}