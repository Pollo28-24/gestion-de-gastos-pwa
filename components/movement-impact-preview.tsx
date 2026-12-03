"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { formatCurrency, formatPercentage } from "@/lib/format";
import type { MovementImpactProjection, MovementType } from "@/lib/types";

interface MovementImpactPreviewProps {
  projection: MovementImpactProjection;
  budgetLimitCents: number;
  draftType: MovementType;
  hasValidAmount: boolean;
}

export function MovementImpactPreview({
  projection,
  budgetLimitCents,
  draftType,
  hasValidAmount,
}: MovementImpactPreviewProps) {
  const barScale = Math.min(1, Math.max(0, projection.projectedPercentage / 100));
  const barColor =
    projection.projectedLevel === "exceeded"
      ? "bg-danger"
      : projection.projectedLevel === "warning"
        ? "bg-amber"
        : "bg-emerald";

  return (
    <aside
      aria-label="Simulador de impacto en presupuesto"
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <h2 className="text-base font-bold text-text">Impacto estimado</h2>
      <p className="mt-0.5 text-[13px] text-muted">
        Previsualización inmediata antes de confirmar el registro.
      </p>

      <div className="mt-4 space-y-3">
        <div className="rounded-xl bg-panel p-3.5">
          <p className="text-[13px] font-semibold text-muted">Saldo disponible</p>
          <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
            <span className="text-sm text-muted">
              Actual: {formatCurrency(projection.currentBalanceCents)}
            </span>
            <span
              className={[
                "text-lg font-bold",
                projection.projectedBalanceCents < 0 ? "text-danger" : "text-text",
              ].join(" ")}
            >
              {hasValidAmount
                ? formatCurrency(projection.projectedBalanceCents)
                : "—"}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-panel p-3.5">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="font-semibold text-muted">Consumo presupuestal</span>
            <span className="font-bold text-text tabular-nums">
              {formatPercentage(projection.currentPercentage)} →{" "}
              {hasValidAmount
                ? formatPercentage(projection.projectedPercentage)
                : formatPercentage(projection.currentPercentage)}
            </span>
          </div>

          <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-surface">
            <div
              className={`motion-bar h-full w-full rounded-full ${barColor}`}
              style={{ transform: `scaleX(${barScale})` }}
            />
          </div>

          <p className="mt-2 text-[13px] text-muted tabular-nums">
            Límite configurado: {formatCurrency(budgetLimitCents)}
          </p>
        </div>

        {hasValidAmount && draftType === "expense" && projection.willCross100 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger-soft p-3 text-[13px] text-danger-ink">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>
              Este gasto superará el <strong>100%</strong> del presupuesto y disparará alerta de límite excedido.
            </span>
          </div>
        ) : hasValidAmount && draftType === "expense" && projection.willCross80 ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber/40 bg-amber-soft p-3 text-[13px] text-amber-ink">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span>
              Este gasto alcanzará el <strong>80%</strong> del límite y activará la notificación nativa del Service Worker.
            </span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-xl bg-emerald-soft/60 p-3 text-[13px] text-emerald-ink">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>
              {hasValidAmount
                ? draftType === "income"
                  ? "Sumarás liquidez adicional a tu saldo disponible."
                  : "Este gasto mantiene tu presupuesto dentro del margen esperado."
                : "Escribe un monto en el formulario para calcular cómo quedará tu presupuesto."}
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
