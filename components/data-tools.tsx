"use client";

import { useRef } from "react";
import { Download, FileSpreadsheet, RotateCcw, Upload } from "lucide-react";

interface DataToolsProps {
  hasMovements: boolean;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onClearMovements: () => void;
}

export function DataTools({
  hasMovements,
  onExportCsv,
  onExportJson,
  onImportJsonFile,
  onClearMovements,
}: DataToolsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    event.target.value = "";
  };

  return (
    <section
      aria-label="Respaldo y datos locales"
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-text">Respaldo y exportación</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            Exporta tu historial a Excel (CSV) o respalda en JSON sin necesidad de conexión.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!hasMovements}
            onClick={onExportCsv}
            data-testid="export-csv-button"
            className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-text hover:bg-panel disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileSpreadsheet className="size-4 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            onClick={onExportJson}
            data-testid="export-json-button"
            className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-text hover:bg-panel"
          >
            <Download className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Respaldar JSON</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="sr-only"
            aria-label="Seleccionar archivo JSON de respaldo"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            data-testid="import-json-button"
            className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-text hover:bg-panel"
          >
            <Upload className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Importar JSON</span>
          </button>

          {hasMovements ? (
            <button
              type="button"
              onClick={onClearMovements}
              data-testid="clear-movements-button"
              className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2 text-[13px] font-semibold text-danger-ink hover:bg-danger/15"
            >
              <RotateCcw className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>Vaciar historial</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
}
