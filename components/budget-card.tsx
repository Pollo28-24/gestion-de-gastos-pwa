"use client";

import { useState } from "react";
import { AlertTriangle, Check, Pencil, X } from "lucide-react";
import { centsToInputValue, formatCurrency, formatPercentage, parseAmountToCents } from "@/lib/format";
import type { FinanceSummary } from "@/lib/types";

interface BudgetCardProps {
  summary: FinanceSummary;
  onUpdateBudget: (limitCents: number) => void;
  showQuickPresets?: boolean;
}

const BUDGET_PRESETS = [
  { label: "$1,000", cents: 100_000 },
  { label: "$2,000", cents: 200_000 },
  { label: "$3,500", cents: 350_000 },
  { label: "$5,000", cents: 500_000 },
] as const;

export function BudgetCard({
  summary,
  onUpdateBudget,
  showQuickPresets = false,
}: BudgetCardProps) {
  const [editing, setEditing] = useState(false);
  const [rawLimit, setRawLimit] = useState("");
  const [error, setError] = useState<string | null>(null);

  const openEditor = () => {
    setRawLimit(centsToInputValue(summary.budgetLimitCents));
    setError(null);
    setEditing(true);
  };

  const cancelEditor = () => {
    setEditing(false);
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = parseAmountToCents(rawLimit);
    if (!parsed) {
      setError("Ingresa un monto válido mayor a $0.00 (máximo 2 decimales).");
      return;
    }

    onUpdateBudget(parsed);
    setEditing(false);
    setError(null);
  };

  const barClass =
    summary.alertLevel === "exceeded"
      ? "bg-danger"
      : summary.alertLevel === "warning"
        ? "bg-amber"
        : "bg-emerald";

  const statusBadgeClass =
    summary.alertLevel === "exceeded"
      ? "bg-danger-soft text-danger-ink"
      : summary.alertLevel === "warning"
        ? "bg-amber-soft text-amber-ink"
        : "bg-emerald-soft text-emerald-ink";

  const statusLabel =
    summary.alertLevel === "exceeded"
      ? "Límite superado"
      : summary.alertLevel === "warning"
        ? "Cerca del límite (≥ 80%)"
        : "Dentro del presupuesto";

  return (
    <section
      aria-label="Presupuesto límite"
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text">Presupuesto límite</h2>
          <p className="mt-0.5 text-[13px] text-muted tabular-nums">
            Límite configurado:{" "}
            <strong className="font-semibold text-text">
              {formatCurrency(summary.budgetLimitCents)}
            </strong>{" "}
            ·{" "}
            {summary.budgetRemainingCents >= 0
              ? `Restan ${formatCurrency(summary.budgetRemainingCents)}`
              : `Excedido por ${formatCurrency(Math.abs(summary.budgetRemainingCents))}`}
          </p>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={openEditor}
            className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-[13px] font-semibold text-text hover:bg-panel"
          >
            <Pencil className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>Editar límite</span>
          </button>
        ) : null}
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} className="motion-panel-in mt-4 space-y-2.5" noValidate>
          <label
            htmlFor="budget-limit-input"
            className="block text-[13px] font-semibold text-text"
          >
            Nuevo presupuesto límite (MXN)
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="budget-limit-input"
              type="text"
              inputMode="decimal"
              value={rawLimit}
              onChange={(e) => {
                setRawLimit(e.target.value);
                if (error) setError(null);
              }}
              placeholder="2000.00"
              autoFocus
              aria-invalid={error ? "true" : undefined}
              aria-describedby={error ? "budget-limit-error" : undefined}
              className="min-h-11 flex-1 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-base font-medium text-text tabular-nums placeholder:text-muted"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                className="motion-press inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-btn-emerald px-4 py-2 text-sm font-semibold text-btn-emerald-fg hover:bg-btn-emerald-hover sm:flex-none"
              >
                <Check className="size-4" strokeWidth={2.2} aria-hidden="true" />
                <span>Guardar</span>
              </button>
              <button
                type="button"
                onClick={cancelEditor}
                className="motion-press inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-sm font-semibold text-text hover:bg-panel"
              >
                <X className="size-4" strokeWidth={2} aria-hidden="true" />
                <span>Cancelar</span>
              </button>
            </div>
          </div>
          {error ? (
            <p id="budget-limit-error" className="text-[13px] font-medium text-danger">
              {error}
            </p>
          ) : null}
        </form>
      ) : null}

      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-[13px]">
          <span
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold transition-colors duration-200",
              statusBadgeClass,
            ].join(" ")}
          >
            {summary.alertLevel !== "normal" ? (
              <AlertTriangle className="size-3.5" strokeWidth={2.2} aria-hidden="true" />
            ) : null}
            <span>{statusLabel}</span>
          </span>

          <span
            data-testid="budget-percentage"
            className="font-bold text-text tabular-nums"
          >
            {formatPercentage(summary.consumedPercentage)} consumido
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Porcentaje de presupuesto consumido"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(summary.progressWidthPercent)}
          className="relative h-3 w-full overflow-hidden rounded-full bg-panel"
        >
          <div
            className={`motion-bar h-full w-full rounded-full ${barClass}`}
            style={{ transform: `scaleX(${summary.progressWidthPercent / 100})` }}
          />
          <span
            aria-hidden="true"
            title="Umbral de alerta: 80%"
            className="absolute inset-y-0 left-[80%] w-0.5 bg-text/30"
          />
        </div>

        <div className="flex justify-between text-[13px] text-muted tabular-nums">
          <span>0%</span>
          <span>Alerta 80%</span>
          <span>100%</span>
        </div>
      </div>

      {showQuickPresets ? (
        <div className="mt-4 border-t border-line pt-4">
          <p className="text-[13px] font-semibold text-muted">Atajos de límite mensual</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {BUDGET_PRESETS.map((preset) => {
              const isCurrent = summary.budgetLimitCents === preset.cents;
              return (
                <button
                  key={preset.cents}
                  type="button"
                  onClick={() => onUpdateBudget(preset.cents)}
                  aria-pressed={isCurrent}
                  className={[
                    "motion-press inline-flex min-h-11 items-center rounded-xl border px-3.5 py-2 text-[13px] font-semibold tabular-nums",
                    isCurrent
                      ? "border-emerald bg-emerald-soft text-emerald-ink"
                      : "border-line-strong bg-surface text-text hover:bg-panel",
                  ].join(" ")}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </section>
  );
}
