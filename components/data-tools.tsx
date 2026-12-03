"use client";

import { useRef } from "react";
import { Download, FileSpreadsheet, RotateCcw, Trash2, Upload } from "lucide-react";

interface DataToolsProps {
  hasMovements: boolean;
  onExportCsv: () => void;
  onExportJson: () => void;
  onImportJsonFile: (file: File) => void;
  onRequestClearMovements: () => void;
  onRequestResetApp: () => void;
}

export function DataTools({
  hasMovements,
  onExportCsv,
  onExportJson,
  onImportJsonFile,
  onRequestClearMovements,
  onRequestResetApp,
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
      <div>
        <h2 className="text-lg font-bold text-text">Respaldo y administración de datos</h2>
        <p className="mt-0.5 text-[13px] text-muted">
          Exporta tu historial a Excel (CSV), genera respaldos JSON o administra tu almacenamiento local sin conexión.
        </p>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <button
          type="button"
          disabled={!hasMovements}
          onClick={onExportCsv}
          data-testid="export-csv-button"
          className="motion-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel disabled:cursor-not-allowed disabled:opacity-45"
        >
          <FileSpreadsheet className="size-4 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
          <span>Exportar CSV (Excel)</span>
        </button>

        <button
          type="button"
          onClick={onExportJson}
          data-testid="export-json-button"
          className="motion-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel"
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
          className="motion-press inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel sm:col-span-2"
        >
          <Upload className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Importar respaldo JSON</span>
        </button>
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <p className="text-[13px] font-semibold text-muted">Acciones destructivas (requieren confirmación)</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!hasMovements}
            onClick={onRequestClearMovements}
            data-testid="clear-movements-button"
            className="motion-press inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2 text-[13px] font-semibold text-danger-ink hover:bg-danger/15 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <RotateCcw className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Vaciar historial</span>
          </button>

          <button
            type="button"
            onClick={onRequestResetApp}
            data-testid="reset-app-button"
            className="motion-press inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-danger/30 bg-surface px-3.5 py-2 text-[13px] font-semibold text-danger-ink hover:bg-danger-soft"
          >
            <Trash2 className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>Restablecer todo</span>
          </button>
        </div>
      </div>
    </section>
  );
}
