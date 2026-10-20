export type ResourceImportRow = {
  rowNumber: number;
  name: string;
  type: string;
  unit: string;
  cost: number | null;
  price: number | null;
  capacity: number | null;
  capacityUnit: string;
  totalQuantity: number | null;
  releasePolicy: "AUTO" | "MANUAL" | "";
  isActive: boolean;
  description: string;
};

export type ResourceImportError = {
  rowNumber: number;
  field: string;
  message: string;
};

export type ResourceImportResult = {
  rows: ResourceImportRow[];
  errors: ResourceImportError[];
};

export type ResourceImportAction = "CREATE" | "UPDATE";

export type ResourceImportPreviewRow = {
  rowNumber: number;
  action: ResourceImportAction;
};

export type ResourceImportPreviewResult = {
  rows: ResourceImportPreviewRow[];
};
