import type { CatalogImportError, CatalogImportResult, CatalogImportRow } from "./import-types";
import {
  getImportValue,
  normalizeImportBoolean,
  normalizeImportNumber,
  normalizeImportText,
  readImportSheet,
} from "@/modules/imports/spreadsheet";

export async function parseCatalogImportFile(file: File): Promise<CatalogImportResult> {
  const { rows: rawRows, headerRowIndex } = await readImportSheet({
    file,
    preferredSheetNames: ["catalogo", "catalog"],
    requiredHeaderGroups: [["nombre", "name"], ["tipo", "type"]],
    missingHeaderMessage:
      'No se pudo encontrar el encabezado. El archivo debe contener las columnas "Nombre" y "Tipo".',
  });

  const rows: CatalogImportRow[] = [];
  const errors: CatalogImportError[] = [];

  rawRows.forEach((raw, index) => {
    const rowNumber = headerRowIndex + index + 2;
    const name = normalizeImportText(getImportValue(raw, ["nombre", "name"]));
    const typeRaw = normalizeImportText(getImportValue(raw, ["tipo", "type"])).toUpperCase();
    const type = typeRaw === "PRODUCT" || typeRaw === "SERVICE" ? typeRaw : "";
    const operationalTypeRaw = normalizeImportText(
      getImportValue(raw, ["comportamiento operativo", "comportamiento", "operational type", "operational behavior"])
    ).toUpperCase();
    const operationalType = ["CONSUMABLE", "RETURNABLE", "NON_STOCK"].includes(operationalTypeRaw)
      ? operationalTypeRaw as "CONSUMABLE" | "RETURNABLE" | "NON_STOCK"
      : "";
    const category = normalizeImportText(getImportValue(raw, ["categoria", "category"]));
    const sku = normalizeImportText(getImportValue(raw, ["sku"]));
    const unit = normalizeImportText(getImportValue(raw, ["unidad", "unit"]));
    const cost = normalizeImportNumber(getImportValue(raw, ["costo", "cost"]));
    const price = normalizeImportNumber(getImportValue(raw, ["precio de venta", "precio", "sale price", "price"]));
    const trackStock = normalizeImportBoolean(getImportValue(raw, ["controla stock", "controlar stock", "track stock"]));
    const initialStock = normalizeImportNumber(getImportValue(raw, ["stock inicial", "initial stock"]));
    const activeRaw = getImportValue(raw, ["activo", "active"]);
    const isActive = normalizeImportText(activeRaw) === "" ? true : normalizeImportBoolean(activeRaw);
    const description = normalizeImportText(getImportValue(raw, ["descripcion", "descripción", "description"]));

    const isEmptyRow =
      !name && !typeRaw && !category && !sku && !unit && cost === null &&
      price === null && initialStock === null && !description;
    if (isEmptyRow) return;

    if (!name) errors.push({ rowNumber, field: "Nombre", message: "El nombre es obligatorio." });
    if (!type) errors.push({ rowNumber, field: "Tipo", message: "El tipo debe ser PRODUCT o SERVICE." });
    if (operationalTypeRaw && !operationalType) {
      errors.push({ rowNumber, field: "Comportamiento operativo", message: "El comportamiento debe ser CONSUMABLE, RETURNABLE o NON_STOCK." });
    }
    if (type === "SERVICE" && operationalTypeRaw) {
      errors.push({ rowNumber, field: "Comportamiento operativo", message: "Los servicios no utilizan comportamiento operativo de producto." });
    }
    if (cost !== null && cost < 0) errors.push({ rowNumber, field: "Costo", message: "El costo no puede ser negativo." });
    if (price !== null && price < 0) errors.push({ rowNumber, field: "Precio de Venta", message: "El precio de venta no puede ser negativo." });
    if (initialStock !== null && initialStock < 0) errors.push({ rowNumber, field: "Stock Inicial", message: "El stock inicial no puede ser negativo." });
    if (type === "SERVICE" && trackStock) errors.push({ rowNumber, field: "Controla Stock", message: "Los servicios no pueden controlar stock." });

    const resolvedOperationalType =
      type === "PRODUCT" ? operationalType || (trackStock ? "CONSUMABLE" : "NON_STOCK") : "";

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
      trackStock: type === "PRODUCT" ? resolvedOperationalType !== "NON_STOCK" : false,
      initialStock: type === "PRODUCT" && resolvedOperationalType !== "NON_STOCK" ? initialStock : null,
      isActive,
      description,
    });
  });

  const skuRows = new Map<string, number[]>();
  for (const row of rows) {
    if (!row.sku) continue;
    const key = row.sku.toUpperCase();
    skuRows.set(key, [...(skuRows.get(key) ?? []), row.rowNumber]);
  }
  for (const [sku, rowNumbers] of skuRows) {
    if (rowNumbers.length <= 1) continue;
    for (const rowNumber of rowNumbers) {
      errors.push({ rowNumber, field: "SKU", message: `El SKU ${sku} está repetido dentro del archivo.` });
    }
  }

  if (rows.length === 0) throw new Error("No se encontraron filas de catálogo para procesar.");
  return { rows, errors };
}
