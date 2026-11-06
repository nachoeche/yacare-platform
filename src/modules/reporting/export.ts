import * as XLSX from "xlsx";
import type { ReportGroup } from "./types";

type Sheet = { name: string; rows: Record<string, string | number | boolean | null | undefined>[] };

export function reportSheets(group: ReportGroup, data: any): Sheet[] {
  if (group === "commercial") return [{ name: "Comercial", rows: data.rows }];
  if (group === "operations") return [{ name: "Operaciones", rows: data.rows }];
  if (group === "inventory") return [{ name: "Inventario", rows: data.rows }];
  if (group === "profitability") return [
    { name: "Operaciones", rows: data.report.operations },
    { name: "Clientes", rows: data.report.clients },
    { name: "Productos", rows: data.report.products },
    { name: "Periodos", rows: data.report.periods },
  ];
  const sheets: Sheet[] = [];
  if (data.invoices) sheets.push({ name: "Facturas", rows: data.invoices.rows });
  if (data.expenses) sheets.push({ name: "Gastos", rows: data.expenses.rows });
  if (data.currentAccounts) sheets.push({ name: "Cuenta corriente", rows: data.currentAccounts.rows });
  return sheets;
}

function escapeCsv(value: unknown) {
  const text = value === null || value === undefined ? "" : Array.isArray(value) || typeof value === "object" ? JSON.stringify(value) : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(sheets: Sheet[]) {
  const parts: string[] = [];
  for (const sheet of sheets) {
    parts.push(`# ${sheet.name}`);
    if (!sheet.rows.length) { parts.push("Sin datos", ""); continue; }
    const headers = Array.from(new Set(sheet.rows.flatMap((row) => Object.keys(row))));
    parts.push(headers.map(escapeCsv).join(","));
    for (const row of sheet.rows) parts.push(headers.map((header) => escapeCsv(row[header])).join(","));
    parts.push("");
  }
  return `\uFEFF${parts.join("\r\n")}`;
}

export function toXlsx(sheets: Sheet[]) {
  const workbook = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.json_to_sheet(sheet.rows.length ? sheet.rows : [{ Resultado: "Sin datos" }]);
    XLSX.utils.book_append_sheet(workbook, ws, sheet.name.slice(0, 31));
  }
  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
