import type { ResourceImportError, ResourceImportResult, ResourceImportRow } from "./import-types";
import {
  getImportValue,
  normalizeImportBoolean,
  normalizeImportNumber,
  normalizeImportText,
  readImportSheet,
} from "@/modules/imports/spreadsheet";

export async function parseResourceImportFile(file: File): Promise<ResourceImportResult> {
  const { rows: rawRows, headerRowIndex } = await readImportSheet({
    file,
    preferredSheetNames: ["recursos", "resources"],
    requiredHeaderGroups: [["nombre", "name"]],
    missingHeaderMessage: 'No se encontró el encabezado. El archivo debe contener la columna "Nombre".',
  });

  const rows: ResourceImportRow[] = [];
  const errors: ResourceImportError[] = [];
  const seenNames = new Set<string>();

  rawRows.forEach((raw, index) => {
    const rowNumber = headerRowIndex + index + 2;
    const name = normalizeImportText(getImportValue(raw, ["nombre", "name"]));
    const type = normalizeImportText(getImportValue(raw, ["tipo", "type"]));
    const unit = normalizeImportText(getImportValue(raw, ["unidad", "unit"]));
    const cost = normalizeImportNumber(getImportValue(raw, ["costo", "cost"]));
    const price = normalizeImportNumber(getImportValue(raw, ["precio", "precio de venta", "price"]));
    const capacity = normalizeImportNumber(getImportValue(raw, ["capacidad", "capacity"]));
    const capacityUnit = normalizeImportText(getImportValue(raw, ["unidad de capacidad", "unidad capacidad", "capacity unit"]));
    const totalQuantity = normalizeImportNumber(getImportValue(raw, ["cantidad total", "cantidad", "total quantity", "quantity"]));
    const policyRaw = normalizeImportText(getImportValue(raw, ["politica de liberacion", "política de liberación", "release policy"])).toUpperCase();
    const releasePolicy = policyRaw === "" ? "AUTO" : policyRaw === "AUTO" || policyRaw === "MANUAL" ? policyRaw : "";
    const activeRaw = getImportValue(raw, ["activo", "active"]);
    const isActive = normalizeImportText(activeRaw) === "" ? true : normalizeImportBoolean(activeRaw);
    const description = normalizeImportText(getImportValue(raw, ["descripcion", "descripción", "description"]));

    if (!name) errors.push({ rowNumber, field: "Nombre", message: "El nombre es obligatorio." });
    const key = name.toLocaleLowerCase("es-AR");
    if (name && seenNames.has(key)) errors.push({ rowNumber, field: "Nombre", message: "El mismo recurso aparece más de una vez en el archivo." });
    if (name) seenNames.add(key);

    for (const [field, value] of [["Costo", cost], ["Precio", price], ["Capacidad", capacity], ["Cantidad total", totalQuantity]] as const) {
      if (value !== null && value < 0) errors.push({ rowNumber, field, message: `${field} debe ser mayor o igual a 0.` });
    }
    if (!releasePolicy) errors.push({ rowNumber, field: "Política de liberación", message: 'Usá "AUTO" o "MANUAL".' });

    rows.push({ rowNumber, name, type, unit, cost, price, capacity, capacityUnit, totalQuantity, releasePolicy, isActive, description });
  });

  if (rows.length === 0) throw new Error("No se encontraron filas de recursos para procesar.");
  return { rows, errors };
}
