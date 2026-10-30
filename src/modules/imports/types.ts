import type { PermissionKey } from "@/modules/rbac/permissions";

export const IMPORT_STAGES = [
  "UPLOAD",
  "PARSE",
  "VALIDATE",
  "PREVIEW",
  "CONFIRM",
  "PROCESS",
  "RESULT",
] as const;

export type ImportStage = (typeof IMPORT_STAGES)[number];

export const IMPORT_TYPES = [
  "CATALOG",
  "RESOURCES",
  "CLIENTS",
  "SUPPLIERS",
  "EMPLOYEES",
  "STOCK",
  "PRICING",
] as const;

export type ImportType = (typeof IMPORT_TYPES)[number];
export type EnabledImportType = "CATALOG" | "RESOURCES";
export type ImportAction = "CREATE" | "UPDATE";

export type ImportError = {
  rowNumber: number;
  field: string;
  message: string;
};

export type ImportRowBase = {
  rowNumber: number;
};

export type ImportParseResult<TRow extends ImportRowBase> = {
  rows: TRow[];
  errors: ImportError[];
};

export type ImportPreviewRow = {
  rowNumber: number;
  action: ImportAction;
};

export type ImportPreviewResult = {
  rows: ImportPreviewRow[];
};

export type ImportProcessResult = {
  total: number;
  created: number;
  updated: number;
};

export type ImportModuleDescriptor = {
  type: ImportType;
  label: string;
  enabled: boolean;
  permission: PermissionKey | null;
};
