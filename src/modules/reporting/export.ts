import ExcelJS from "exceljs";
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

export async function toXlsx(sheets: Sheet[]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name.slice(0, 31));
    const items = sheet.rows.length ? sheet.rows : [{ Resultado: "Sin datos" }];
    const headers = Array.from(new Set(items.flatMap((row) => Object.keys(row))));
    worksheet.addRow(headers);
    for (const item of items) {
      worksheet.addRow(headers.map((header) => item[header] ?? null));
    }
    worksheet.getRow(1).font = { bold: true };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
  }
  const bytes = await workbook.xlsx.writeBuffer();
  return Buffer.from(bytes);
}
