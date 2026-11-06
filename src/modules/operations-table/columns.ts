export const OPERATION_TABLE_COLUMNS = [
  "name", "status", "type", "client", "startsAt", "endsAt",
  "responsible", "location", "origin", "deliveryAt", "pickupAt", "items", "createdAt",
] as const;
export type OperationTableColumn = (typeof OPERATION_TABLE_COLUMNS)[number];
export const DEFAULT_OPERATION_COLUMNS: OperationTableColumn[] = [
  "name", "status", "type", "client", "startsAt", "responsible", "location", "items",
];
export const OPERATION_COLUMN_LABELS: Record<OperationTableColumn, string> = {
  name: "Operación", status: "Estado", type: "Tipo", client: "Cliente",
  startsAt: "Inicio", endsAt: "Fin", responsible: "Responsable", location: "Ubicación",
  origin: "Origen", deliveryAt: "Entrega", pickupAt: "Retiro", items: "Ítems", createdAt: "Creada",
};
export function normalizeOperationColumns(input: unknown): OperationTableColumn[] {
  if (!Array.isArray(input) || input.length > OPERATION_TABLE_COLUMNS.length) throw new Error("Columnas inválidas.");
  const unique = new Set(input);
  if (unique.size !== input.length || input.some((key) => typeof key !== "string" || !OPERATION_TABLE_COLUMNS.includes(key as OperationTableColumn))) {
    throw new Error("Columnas inválidas.");
  }
  if (!unique.has("name") || !unique.has("status")) throw new Error("Operación y Estado son columnas obligatorias.");
  return input as OperationTableColumn[];
}
