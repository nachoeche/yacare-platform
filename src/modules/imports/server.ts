import { prisma } from "@/lib/prisma";
import { importCatalogItems } from "@/modules/catalog/actions";
import type { CatalogImportRow } from "@/modules/catalog/import-types";
import { importResources } from "@/modules/resources/actions";
import type { ResourceImportRow } from "@/modules/resources/import-types";
import { getImportModule } from "./registry";
import type { EnabledImportType, ImportPreviewResult, ImportProcessResult } from "./types";

function assertRows(rows: unknown): asserts rows is Array<Record<string, unknown> & { rowNumber: number }> {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("No hay filas para importar.");
  }
}

export function resolveEnabledImportType(type: string): EnabledImportType {
  const normalized = type.toUpperCase();
  const module = getImportModule(normalized);
  if (!module || !module.enabled || (normalized !== "CATALOG" && normalized !== "RESOURCES")) {
    throw new Error("El tipo de importación todavía no está habilitado.");
  }
  return normalized;
}

export function getImportPermission(type: EnabledImportType) {
  const module = getImportModule(type);
  if (!module?.permission) throw new Error("La importación no tiene un permiso configurado.");
  return module.permission;
}

export async function previewImport(type: EnabledImportType, companyId: string, input: unknown): Promise<ImportPreviewResult> {
  assertRows(input);

  if (type === "CATALOG") {
    const rows = input as unknown as CatalogImportRow[];
    const skus = Array.from(new Set(rows.map((row) => row.sku?.trim()).filter((sku): sku is string => Boolean(sku))));
    const existing = skus.length
      ? await prisma.catalogItem.findMany({ where: { companyId, sku: { in: skus } }, select: { sku: true } })
      : [];
    const existingSkus = new Set(existing.map((item) => item.sku).filter((sku): sku is string => Boolean(sku)));
    return {
      rows: rows.map((row) => ({
        rowNumber: row.rowNumber,
        action: row.sku?.trim() && existingSkus.has(row.sku.trim()) ? "UPDATE" : "CREATE",
      })),
    };
  }

  const rows = input as unknown as ResourceImportRow[];
  const existing = await prisma.resource.findMany({ where: { companyId }, select: { name: true } });
  const names = new Set(existing.map((item) => item.name.trim().toLocaleLowerCase("es-AR")));
  return {
    rows: rows.map((row) => ({
      rowNumber: row.rowNumber,
      action: names.has(row.name.trim().toLocaleLowerCase("es-AR")) ? "UPDATE" : "CREATE",
    })),
  };
}

function validateCatalogRows(rows: CatalogImportRow[]) {
  for (const row of rows) {
    if (!row.name?.trim()) throw new Error(`La fila ${row.rowNumber} no tiene nombre.`);
    if (row.type !== "PRODUCT" && row.type !== "SERVICE") throw new Error(`La fila ${row.rowNumber} tiene un tipo inválido.`);
    if (row.type === "PRODUCT" && !["CONSUMABLE", "RETURNABLE", "NON_STOCK"].includes(row.operationalType)) {
      throw new Error(`La fila ${row.rowNumber} tiene un comportamiento operativo inválido.`);
    }
    if (row.type === "SERVICE" && row.operationalType) throw new Error(`La fila ${row.rowNumber} no puede definir comportamiento operativo para un servicio.`);
    for (const [label, value] of [["costo", row.cost], ["precio", row.price], ["stock inicial", row.initialStock]] as const) {
      if (value !== null && (!Number.isFinite(value) || value < 0)) throw new Error(`La fila ${row.rowNumber} tiene ${label} inválido.`);
    }
  }
}

function validateResourceRows(rows: ResourceImportRow[]) {
  for (const row of rows) {
    if (!row.name?.trim()) throw new Error(`La fila ${row.rowNumber} no tiene nombre.`);
    for (const [label, value] of [["costo", row.cost], ["precio", row.price], ["capacidad", row.capacity], ["cantidad total", row.totalQuantity]] as const) {
      if (value !== null && (!Number.isFinite(value) || value < 0)) throw new Error(`La fila ${row.rowNumber} tiene ${label} inválido.`);
    }
    if (row.releasePolicy !== "AUTO" && row.releasePolicy !== "MANUAL") throw new Error(`La fila ${row.rowNumber} tiene una política de liberación inválida.`);
  }
}

export async function processImport(type: EnabledImportType, companyId: string, input: unknown): Promise<ImportProcessResult> {
  assertRows(input);

  if (type === "CATALOG") {
    const rows = input as unknown as CatalogImportRow[];
    validateCatalogRows(rows);
    return importCatalogItems(companyId, rows.map((row) => ({
      name: row.name,
      type: row.type as "PRODUCT" | "SERVICE",
      operationalType: row.type === "PRODUCT" ? row.operationalType as "CONSUMABLE" | "RETURNABLE" | "NON_STOCK" : null,
      category: row.category,
      sku: row.sku,
      unit: row.unit,
      cost: row.cost,
      price: row.price,
      trackStock: row.trackStock,
      initialStock: row.initialStock,
      isActive: row.isActive,
      description: row.description,
    })));
  }

  const rows = input as unknown as ResourceImportRow[];
  validateResourceRows(rows);
  return importResources(companyId, rows.map((row) => ({
    name: row.name,
    description: row.description,
    type: row.type,
    unit: row.unit,
    cost: row.cost,
    price: row.price,
    capacity: row.capacity,
    capacityUnit: row.capacityUnit,
    totalQuantity: row.totalQuantity,
    releasePolicy: row.releasePolicy as "AUTO" | "MANUAL",
    isActive: row.isActive,
  })));
}
