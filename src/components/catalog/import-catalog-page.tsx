"use client";

import Link from "next/link";
import {
  ChangeEvent,
  DragEvent,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  Download,
  FileSpreadsheet,
  Info,
  Upload,
} from "lucide-react";

import { parseCatalogImportFile } from "@/modules/catalog/parse-import-file";

import type {
  CatalogImportPreviewResult,
  CatalogImportResult,
} from "@/modules/catalog/import-types";

type Props = {
  companyName: string;
};

type ImportSummary = {
  total: number;
  created: number;
  updated: number;
};

export function ImportCatalogPage({
  companyName,
}: Props) {
  const inputRef =
    useRef<HTMLInputElement>(null);

  const [file, setFile] =
    useState<File | null>(null);

  const [dragging, setDragging] =
    useState(false);

  const [error, setError] =
    useState("");

  const [processing, setProcessing] =
    useState(false);

  const [importing, setImporting] =
    useState(false);

  const [
    importResult,
    setImportResult,
  ] =
    useState<CatalogImportResult | null>(
      null
    );

  const [
    previewResult,
    setPreviewResult,
  ] =
    useState<CatalogImportPreviewResult | null>(
      null
    );

  const [
    importSummary,
    setImportSummary,
  ] =
    useState<ImportSummary | null>(null);

  function validateFile(
    selectedFile: File
  ) {
    const extension =
      selectedFile.name
        .split(".")
        .pop()
        ?.toLowerCase();

    if (
      !extension ||
      !["xlsx", "csv"].includes(
        extension
      )
    ) {
      setError(
        "El archivo debe tener formato .xlsx o .csv."
      );

      setFile(null);
      setImportResult(null);
      setPreviewResult(null);

      return;
    }

    setError("");
    setFile(selectedFile);
    setImportResult(null);
    setPreviewResult(null);
    setImportSummary(null);
  }

  function handleFileChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFile =
      event.target.files?.[0];

    if (!selectedFile) {
      return;
    }

    validateFile(selectedFile);
  }

  function handleDrop(
    event: DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();

    setDragging(false);

    const selectedFile =
      event.dataTransfer.files?.[0];

    if (!selectedFile) {
      return;
    }

    validateFile(selectedFile);
  }

  function handleRemoveFile() {
    setFile(null);
    setImportResult(null);
    setPreviewResult(null);
    setImportSummary(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  async function handleContinue() {
    if (!file) {
      return;
    }

    setProcessing(true);
    setError("");
    setImportResult(null);
    setPreviewResult(null);

    try {
      /*
       * Primero parseamos y validamos
       * el archivo localmente.
       */
      const result =
        await parseCatalogImportFile(
          file
        );

      setImportResult(result);

      /*
       * Si el archivo ya tiene errores,
       * no necesitamos consultar la DB.
       */
      if (
        result.errors.length > 0
      ) {
        return;
      }

      /*
       * Consultamos la base para saber
       * qué filas serán CREATE o UPDATE.
       */
      const response = await fetch(
        "/api/imports/catalog/preview",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            rows: result.rows,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo generar la vista previa."
        );

        return;
      }

      setPreviewResult(data);
    } catch (error) {
      setImportResult(null);
      setPreviewResult(null);

      setError(
        error instanceof Error
          ? error.message
          : "No se pudo procesar el archivo."
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleConfirmImport() {
    if (!importResult) {
      return;
    }

    if (
      importResult.errors.length > 0
    ) {
      return;
    }

    setImporting(true);
    setError("");

    try {
      const response = await fetch(
        "/api/imports/catalog/confirm",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
          },
          body: JSON.stringify({
            rows: importResult.rows,
          }),
        }
      );

      const data =
        await response.json();

      if (!response.ok) {
        setError(
          data.error ??
            "No se pudo importar el catálogo."
        );

        return;
      }

      setImportSummary({
        total: data.total,
        created: data.created,
        updated: data.updated,
      });
    } catch {
      setError(
        "Ocurrió un error inesperado durante la importación."
      );
    } finally {
      setImporting(false);
    }
  }

  if (importSummary) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-2xl font-semibold text-emerald-700">
            ✓
          </div>

          <h1 className="mt-5 text-2xl font-semibold text-slate-900">
            Importación completada
          </h1>

          <p className="mt-2 text-neutral-500">
            El catálogo fue actualizado
            correctamente.
          </p>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SummaryCard
              label="Procesados"
              value={
                importSummary.total
              }
            />

            <SummaryCard
              label="Creados"
              value={
                importSummary.created
              }
            />

            <SummaryCard
              label="Actualizados"
              value={
                importSummary.updated
              }
            />
          </div>

          <Link
            href="/dashboard/products"
            className="mt-7 inline-flex h-11 items-center rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800"
          >
            Volver al catálogo
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px]">
      <div className="mb-7">
        <Link
          href="/dashboard/products"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-emerald-700"
        >
          <ArrowLeft size={17} />

          Volver al catálogo
        </Link>

        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Importar catálogo
        </h1>

        <p className="mt-1 text-neutral-500">
          Cargá productos y servicios de{" "}
          {companyName} en forma masiva.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <FileSpreadsheet
                  size={22}
                />
              </div>

              <div className="flex-1">
                <h2 className="text-lg font-semibold text-slate-900">
                  Plantilla de importación
                </h2>

                <p className="mt-1 text-sm leading-6 text-neutral-500">
                  Descargá el archivo de
                  ejemplo con las columnas
                  requeridas, valores de
                  muestra e instrucciones
                  para completar cada campo.
                </p>

                <a
                  href="/templates/Plantilla_Importacion_Catalogo_Yacare.xlsx"
                  download
                  className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                >
                  <Download size={17} />
                  Descargar plantilla
                </a>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Subir archivo
              </h2>

              <p className="mt-1 text-sm text-neutral-500">
                Seleccioná el Excel o CSV
                que contiene tu catálogo.
              </p>
            </div>

            {!importResult && (
              <>
                <div
                  onDragEnter={(
                    event
                  ) => {
                    event.preventDefault();

                    setDragging(true);
                  }}
                  onDragOver={(
                    event
                  ) => {
                    event.preventDefault();

                    setDragging(true);
                  }}
                  onDragLeave={(
                    event
                  ) => {
                    event.preventDefault();

                    setDragging(false);
                  }}
                  onDrop={
                    handleDrop
                  }
                  onClick={() =>
                    inputRef.current?.click()
                  }
                  className={`mt-6 flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 text-center transition ${
                    dragging
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-neutral-300 bg-neutral-50/50 hover:border-emerald-400 hover:bg-emerald-50/30"
                  }`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <Upload size={26} />
                  </div>

                  <p className="mt-4 font-medium text-slate-900">
                    Arrastrá tu archivo acá
                  </p>

                  <p className="mt-1 text-sm text-neutral-500">
                    o hacé click para
                    seleccionarlo
                  </p>

                  <p className="mt-4 text-xs text-neutral-400">
                    Formatos admitidos:
                    .xlsx y .csv
                  </p>

                  <input
                    ref={inputRef}
                    type="file"
                    accept=".xlsx,.csv"
                    onChange={
                      handleFileChange
                    }
                    className="hidden"
                  />
                </div>

                {error && (
                  <div className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                {file && (
                  <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-emerald-100 bg-emerald-50/50 p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <FileSpreadsheet
                        size={21}
                        className="shrink-0 text-emerald-700"
                      />

                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {file.name}
                        </p>

                        <p className="mt-0.5 text-xs text-neutral-500">
                          {formatFileSize(
                            file.size
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(
                        event
                      ) => {
                        event.stopPropagation();

                        handleRemoveFile();
                      }}
                      className="text-sm font-medium text-neutral-500 transition hover:text-red-600"
                    >
                      Quitar
                    </button>
                  </div>
                )}

                <div className="mt-6 flex justify-end gap-3 border-t border-neutral-100 pt-5">
                  <Link
                    href="/dashboard/products"
                    className="flex h-10 items-center rounded-xl border border-neutral-300 px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50"
                  >
                    Cancelar
                  </Link>

                  <button
                    type="button"
                    onClick={
                      handleContinue
                    }
                    disabled={
                      !file ||
                      processing
                    }
                    className="h-10 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {processing
                      ? "Procesando..."
                      : "Continuar"}
                  </button>
                </div>
              </>
            )}

            {importResult && (
              <>
                {error && (
                  <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                )}

                <ImportPreview
                  result={
                    importResult
                  }
                  preview={
                    previewResult
                  }
                  onBack={() => {
                    setImportResult(
                      null
                    );

                    setPreviewResult(
                      null
                    );

                    setError("");
                  }}
                  onConfirm={
                    handleConfirmImport
                  }
                  importing={
                    importing
                  }
                />
              </>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Info
                size={18}
                className="text-emerald-700"
              />

              <h2 className="font-semibold text-slate-900">
                Antes de importar
              </h2>
            </div>

            <div className="mt-4 space-y-4 text-sm text-neutral-600">
              <InfoItem
                number="1"
                title="Descargá la plantilla"
              >
                Utilizá el formato
                preparado por Yacaré para
                evitar errores.
              </InfoItem>

              <InfoItem
                number="2"
                title="Completá tu catálogo"
              >
                Podés agregar productos y
                servicios en el mismo
                archivo.
              </InfoItem>

              <InfoItem
                number="3"
                title="Subí el archivo"
              >
                Yacaré va a validar los
                datos antes de modificar
                tu catálogo.
              </InfoItem>

              <InfoItem
                number="4"
                title="Revisá y confirmá"
              >
                Vas a poder ver errores,
                altas y actualizaciones
                antes de confirmar.
              </InfoItem>
            </div>
          </section>

          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
            <p className="text-sm font-medium text-amber-900">
              No se importará nada
              automáticamente
            </p>

            <p className="mt-2 text-sm leading-6 text-amber-800/80">
              Primero vamos a mostrarte una
              vista previa con las filas
              válidas, errores, nuevas
              altas y actualizaciones
              detectadas.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

function ImportPreview({
  result,
  preview,
  onBack,
  onConfirm,
  importing,
}: {
  result: CatalogImportResult;
  preview: CatalogImportPreviewResult | null;
  onBack: () => void;
  onConfirm: () => void;
  importing: boolean;
}) {
  const errorRows = new Set(
    result.errors.map(
      (error) =>
        error.rowNumber
    )
  );

  const validRows =
    result.rows.filter(
      (row) =>
        !errorRows.has(
          row.rowNumber
        )
    );

  const actionByRow =
    new Map(
      preview?.rows.map(
        (row) => [
          row.rowNumber,
          row.action,
        ]
      ) ?? []
    );

  const createCount =
    preview?.rows.filter(
      (row) =>
        row.action === "CREATE"
    ).length ?? 0;

  const updateCount =
    preview?.rows.filter(
      (row) =>
        row.action === "UPDATE"
    ).length ?? 0;

  return (
    <div className="mt-6">
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">
            Vista previa
          </h3>

          <p className="mt-1 text-sm text-neutral-500">
            Revisá qué cambios realizará
            Yacaré antes de confirmar.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <SummaryBadge>
            {result.rows.length} filas
          </SummaryBadge>

          <SummaryBadge variant="success">
            {validRows.length} filas válidas
          </SummaryBadge>

          {preview &&
            result.errors.length ===
              0 && (
              <>
                <SummaryBadge variant="create">
                  {createCount} nuevas
                </SummaryBadge>

                <SummaryBadge variant="update">
                  {updateCount} a
                  actualizar
                </SummaryBadge>
              </>
            )}

          <SummaryBadge
            variant={
              result.errors.length >
              0
                ? "error"
                : "success"
            }
          >
            {result.errors.length}{" "}
            errores
          </SummaryBadge>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto rounded-xl border border-neutral-200">
        <table className="w-full min-w-[1140px]">
          <thead className="bg-neutral-50">
            <tr className="text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
              <th className="px-4 py-3">
                Fila
              </th>

              <th className="px-4 py-3">
                Nombre
              </th>

              <th className="px-4 py-3">
                Tipo
              </th>

              <th className="px-4 py-3">
                Comportamiento
              </th>

              <th className="px-4 py-3">
                Categoría
              </th>

              <th className="px-4 py-3">
                SKU
              </th>

              <th className="px-4 py-3">
                Costo
              </th>

              <th className="px-4 py-3">
                Precio de Venta
              </th>

              <th className="px-4 py-3">
                Stock inicial
              </th>

              <th className="px-4 py-3">
                Acción
              </th>

              <th className="px-4 py-3">
                Estado
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-100">
            {result.rows.map(
              (row) => {
                const rowErrors =
                  result.errors.filter(
                    (error) =>
                      error.rowNumber ===
                      row.rowNumber
                  );

                const hasErrors =
                  rowErrors.length > 0;

                const action =
                  actionByRow.get(
                    row.rowNumber
                  );

                return (
                  <tr
                    key={
                      row.rowNumber
                    }
                    className={
                      hasErrors
                        ? "bg-red-50/40"
                        : ""
                    }
                  >
                    <td className="px-4 py-3 text-sm text-neutral-500">
                      {
                        row.rowNumber
                      }
                    </td>

                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-slate-900">
                        {row.name ||
                          "—"}
                      </p>

                      {hasErrors && (
                        <div className="mt-2 space-y-1">
                          {rowErrors.map(
                            (
                              rowError,
                              index
                            ) => (
                              <p
                                key={`${row.rowNumber}-${index}`}
                                className="text-xs text-red-600"
                              >
                                {
                                  rowError.field
                                }
                                :{" "}
                                {
                                  rowError.message
                                }
                              </p>
                            )
                          )}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {row.type ||
                        "—"}
                    </td>

                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {row.type === "PRODUCT"
                        ? row.operationalType || "—"
                        : "No aplica"}
                    </td>

                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {row.category ||
                        "—"}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-sm text-neutral-600">
                      {row.sku ||
                        "—"}
                    </td>

                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {formatCurrency(
                        row.cost
                      )}
                    </td>

                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {formatCurrency(
                        row.price
                      )}
                    </td>

                    <td className="px-4 py-3 text-sm text-neutral-600">
                      {row.initialStock ??
                        "—"}
                    </td>

                    <td className="px-4 py-3">
                      {hasErrors ? (
                        <span className="text-sm text-neutral-400">
                          —
                        </span>
                      ) : action ===
                        "UPDATE" ? (
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                          Actualizar
                        </span>
                      ) : action ===
                        "CREATE" ? (
                        <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
                          Crear
                        </span>
                      ) : (
                        <span className="text-xs text-neutral-400">
                          Analizando...
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          hasErrors
                            ? "bg-red-100 text-red-700"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {hasErrors
                          ? "Revisar"
                          : "Válida"}
                      </span>
                    </td>
                  </tr>
                );
              }
            )}
          </tbody>
        </table>
      </div>

      {result.errors.length >
        0 && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <p className="text-sm font-medium text-amber-900">
            Hay errores que deben
            corregirse
          </p>

          <p className="mt-1 text-xs leading-5 text-amber-800/80">
            Corregí las filas marcadas
            en el archivo y volvé a
            procesarlo antes de
            confirmar la importación.
          </p>
        </div>
      )}

      {preview &&
        updateCount > 0 &&
        result.errors.length === 0 && (
          <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3">
            <p className="text-sm font-medium text-blue-900">
              Se actualizarán productos
              existentes
            </p>

            <p className="mt-1 text-xs leading-5 text-blue-800/80">
              Los ítems identificados
              por SKU como existentes
              conservarán sus movimientos
              de stock. El campo Stock
              Inicial no se volverá a
              aplicar.
            </p>
          </div>
        )}

      <div className="mt-6 flex justify-end gap-3 border-t border-neutral-100 pt-5">
        <button
          type="button"
          onClick={onBack}
          disabled={importing}
          className="h-10 rounded-xl border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Volver
        </button>

        <button
          type="button"
          onClick={onConfirm}
          disabled={
            result.errors.length >
              0 ||
            result.rows.length ===
              0 ||
            !preview ||
            importing
          }
          className="h-10 rounded-xl bg-emerald-700 px-5 text-sm font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {importing
            ? "Importando..."
            : "Confirmar importación"}
        </button>
      </div>
    </div>
  );
}

function SummaryBadge({
  children,
  variant = "default",
}: {
  children: React.ReactNode;
  variant?:
    | "default"
    | "success"
    | "error"
    | "create"
    | "update";
}) {
  const styles = {
    default:
      "bg-neutral-100 text-neutral-600",

    success:
      "bg-emerald-50 text-emerald-700",

    error:
      "bg-red-50 text-red-700",

    create:
      "bg-violet-50 text-violet-700",

    update:
      "bg-blue-50 text-blue-700",
  };

  return (
    <span
      className={`rounded-full px-3 py-1.5 text-xs font-medium ${styles[variant]}`}
    >
      {children}
    </span>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-xl bg-neutral-50 p-4">
      <p className="text-2xl font-semibold text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-neutral-500">
        {label}
      </p>
    </div>
  );
}

function InfoItem({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-700">
        {number}
      </div>

      <div>
        <p className="font-medium text-neutral-800">
          {title}
        </p>

        <p className="mt-1 text-xs leading-5 text-neutral-500">
          {children}
        </p>
      </div>
    </div>
  );
}

function formatFileSize(
  bytes: number
) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (
    bytes <
    1024 * 1024
  ) {
    return `${(
      bytes / 1024
    ).toFixed(1)} KB`;
  }

  return `${(
    bytes /
    (1024 * 1024)
  ).toFixed(1)} MB`;
}

function formatNumber(
  value: number | null
) {
  if (
    value === null ||
    value === undefined
  ) {
    return "—";
  }

  return new Intl.NumberFormat(
    "es-AR",
    {
      maximumFractionDigits: 2,
    }
  ).format(value);
}

function formatCurrency(
  value: number | null
) {
  if (
    value === null ||
    value === undefined
  ) {
    return "—";
  }

  return new Intl.NumberFormat(
    "es-AR",
    {
      style: "currency",
      currency: "ARS",
      maximumFractionDigits: 2,
    }
  ).format(value);
}
