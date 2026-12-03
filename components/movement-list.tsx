"use client";

import { ListPlus, Wallet } from "lucide-react";
import { MovementItem } from "@/components/movement-item";
import type { Movement } from "@/lib/types";

interface MovementListProps {
  movements: readonly Movement[];
  totalCount: number;
  editingId: string | null;
  recentMovementId: string | null;
  onEdit: (movement: Movement) => void;
  onDelete: (id: string) => void;
  onResetFilters: () => void;
  onLoadSample: () => void;
}

export function MovementList({
  movements,
  totalCount,
  editingId,
  recentMovementId,
  onEdit,
  onDelete,
  onResetFilters,
  onLoadSample,
}: MovementListProps) {
  if (totalCount === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-panel/60 px-6 py-8 text-center">
        <h3 className="inline-flex items-center justify-center gap-2 text-base font-bold text-text">
          <Wallet className="size-5 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
          <span>Aún no tienes movimientos registrados</span>
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
          Registra tu primer ingreso o gasto diario arriba; se guarda al instante en tu
          dispositivo incluso en modo avión.
        </p>
        <button
          type="button"
          onClick={onLoadSample}
          data-testid="load-sample-button"
          className="motion-press mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel"
        >
          <ListPlus className="size-4 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
          <span>Cargar datos de ejemplo</span>
        </button>
      </div>
    );
  }

  if (movements.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-panel/60 px-6 py-8 text-center">
        <p className="text-sm font-semibold text-text">
          Ningún movimiento coincide con tu filtro actual.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="motion-press mt-3 inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel"
        >
          Mostrar todos
        </button>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {movements.map((movement) => (
        <MovementItem
          key={movement.id}
          movement={movement}
          isEditing={editingId === movement.id}
          isRecent={recentMovementId === movement.id}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
