"use client";

import { ArrowRight, TrendingDown, ShieldAlert, Receipt } from "lucide-react";
import { getCategoryById } from "@/lib/categories";
import { formatCurrency } from "@/lib/format";
import type { Movement, PeriodInsights } from "@/lib/types";

interface SummaryInsightsProps {
  insights: PeriodInsights;
  recentMovements: readonly Movement[];
  onGoToRegister: () => void;
  onGoToHistory: () => void;
  onLoadSample: () => void;
}

export function SummaryInsights({
  insights,
  recentMovements,
  onGoToRegister,
  onGoToHistory,
  onLoadSample,
}: SummaryInsightsProps) {
  return (
    <div className="space-y-5">
      <section
        aria-label="Indicadores operativos"
        className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
      >
        <h2 className="text-base font-bold text-text">Panorama del periodo</h2>

        <dl className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="min-w-0 rounded-xl bg-panel p-3.5">
            <dt className="flex items-center gap-1.5 text-[13px] font-semibold text-muted">
              <TrendingDown className="size-4 shrink-0 text-amber-ink" strokeWidth={2} aria-hidden="true" />
              <span>Gasto promedio</span>
            </dt>
            <dd className="mt-1.5 text-lg font-bold text-text tabular-nums">
              {formatCurrency(insights.averageExpenseCents)}
            </dd>
            <p className="mt-0.5 text-[13px] text-muted tabular-nums">
              {insights.expenseCount} {insights.expenseCount === 1 ? "egreso" : "egresos"}
            </p>
          </div>

          <div className="min-w-0 rounded-xl bg-panel p-3.5">
            <dt className="flex items-center gap-1.5 text-[13px] font-semibold text-muted">
              <Receipt className="size-4 shrink-0 text-danger-ink" strokeWidth={2} aria-hidden="true" />
              <span>Mayor gasto</span>
            </dt>
            <dd className="mt-1.5 truncate text-lg font-bold text-text tabular-nums">
              {insights.largestExpense
                ? formatCurrency(insights.largestExpense.amountCents)
                : "$0.00"}
            </dd>
            <p className="mt-0.5 truncate text-[13px] text-muted">
              {insights.largestExpense
                ? `${insights.largestExpense.concept} (${getCategoryById(insights.largestExpense.category).label})`
                : "Sin gastos aún"}
            </p>
          </div>

          <div className="min-w-0 rounded-xl bg-panel p-3.5">
            <dt className="flex items-center gap-1.5 text-[13px] font-semibold text-muted">
              <ShieldAlert className="size-4 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
              <span>Margen antes del 80%</span>
            </dt>
            <dd className="mt-1.5 text-lg font-bold text-text tabular-nums">
              {formatCurrency(insights.remainingBefore80Cents)}
            </dd>
            <p className="mt-0.5 text-[13px] text-muted">
              {insights.remainingBefore80Cents > 0
                ? "Disponible antes de alerta"
                : "Umbral 80% ya alcanzado"}
            </p>
          </div>
        </dl>
      </section>

      <section
        aria-label="Actividad reciente"
        className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-text">Últimos movimientos</h2>
          {insights.movementCount > 0 ? (
            <button
              type="button"
              onClick={onGoToHistory}
              className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-1.5 text-[13px] font-semibold text-text hover:bg-panel"
            >
              <span>Ver historial ({insights.movementCount})</span>
              <ArrowRight className="size-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {recentMovements.length === 0 ? (
          <div className="mt-3 border-t border-line pt-5 text-center">
            <p className="text-sm font-semibold text-text">
              Todavía no hay movimientos en este periodo
            </p>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-pretty text-muted">
              Captura tu primer ingreso o gasto en Registrar, o carga un ejemplo de inicio rápido.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={onGoToRegister}
                className="motion-press inline-flex min-h-11 items-center rounded-xl bg-btn-emerald px-4 py-2 text-[13px] font-semibold text-btn-emerald-fg hover:bg-btn-emerald-hover"
              >
                Registrar movimiento
              </button>
              <button
                type="button"
                onClick={onLoadSample}
                data-testid="load-sample-button"
                className="motion-press inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel"
              >
                Cargar ejemplo
              </button>
            </div>
          </div>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {recentMovements.map((item) => {
              const isIncome = item.type === "income";
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text">
                      {item.concept}
                    </p>
                    <p className="text-[13px] text-muted">
                      {getCategoryById(item.category).label}
                    </p>
                  </div>
                  <span
                    className={[
                      "shrink-0 text-sm font-bold tabular-nums",
                      isIncome ? "text-emerald-ink" : "text-danger-ink",
                    ].join(" ")}
                  >
                    {isIncome ? "+" : "−"}
                    {formatCurrency(item.amountCents)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
