export type ReportGroup = "commercial" | "operations" | "inventory" | "finance" | "profitability";
export type ReportFormat = "csv" | "xlsx" | "pdf";

export type ReportingDateRange = { from?: Date; to?: Date };

export const REPORT_GROUPS: ReportGroup[] = ["commercial", "operations", "inventory", "finance", "profitability"];

export const REPORT_GROUP_LABELS: Record<ReportGroup, string> = {
  commercial: "Comercial",
  operations: "Operaciones",
  inventory: "Inventario",
  finance: "Finanzas",
  profitability: "Rentabilidad",
};
