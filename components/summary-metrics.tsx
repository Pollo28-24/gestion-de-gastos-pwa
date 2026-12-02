"use client";

import { ArrowDownRight, ArrowUpRight, Wallet } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import type { FinanceSummary } from "@/lib/types";

interface SummaryMetricsProps {
  summary: FinanceSummary;
}

export function SummaryMetrics({ summary }: SummaryMetricsProps) {
  const isNegativeBalance = summary.availableBalanceCents < 0;

  return (
    <section aria-label="Resumen financiero" className="space-y-3">
      <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold text-muted">Saldo disponible</p>
            <p
              data-testid="available-balance"
              className={[
                "mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl",
                isNegativeBalance ? "text-danger" : "text-text",
              ].join(" ")}
            >
              {formatCurrency(summary.availableBalanceCents)}
            </p>
            <p className="mt-1 text-[13px] text-muted">
              Presupuesto ({formatCurrency(summary.budgetLimitCents)}) + ingresos − egresos
            </p>
          </div>

          <span
            aria-hidden="true"
            className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-ink"
          >
            <Wallet className="size-5" strokeWidth={2} />
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-line pt-4 sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-panel px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-soft text-emerald-ink"
              >
                <ArrowUpRight className="size-4" strokeWidth={2.2} />
              </span>
              <span className="text-[13px] font-semibold text-muted">Total ingresos</span>
            </div>
            <span
              data-testid="total-income"
              className="text-base font-bold text-emerald-ink tabular-nums"
            >
              {formatCurrency(summary.totalIncomeCents)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-panel px-4 py-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-danger-soft text-danger-ink"
              >
                <ArrowDownRight className="size-4" strokeWidth={2.2} />
              </span>
              <span className="text-[13px] font-semibold text-muted">Total egresos</span>
            </div>
            <span
              data-testid="total-expense"
              className="text-base font-bold text-danger-ink tabular-nums"
            >
              {formatCurrency(summary.totalExpenseCents)}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
