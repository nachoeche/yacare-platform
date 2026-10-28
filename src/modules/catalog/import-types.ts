export type CatalogImportRow = {
  rowNumber: number;
  name: string;
  type: "PRODUCT" | "SERVICE" | "";
  operationalType: "CONSUMABLE" | "RETURNABLE" | "NON_STOCK" | "";
  category: string;
  sku: string;
  unit: string;
  cost: number | null;
  price: number | null;
  trackStock: boolean;
  initialStock: number | null;
  isActive: boolean;
  description: string;
};

export type CatalogImportError = {
  rowNumber: number;
  field: string;
  message: string;
};

export type CatalogImportResult = {
  rows: CatalogImportRow[];
  errors: CatalogImportError[];
};

export type CatalogImportAction =
  | "CREATE"
  | "UPDATE";

export type CatalogImportPreviewRow = {
  rowNumber: number;
  action: CatalogImportAction;
};

export type CatalogImportPreviewResult = {
  rows: CatalogImportPreviewRow[];
};