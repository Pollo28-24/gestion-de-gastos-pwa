"use client";

import { Wallet } from "lucide-react";
import { MovementItem } from "@/components/movement-item";
import type { Movement } from "@/lib/types";

interface MovementListProps {
  movements: readonly Movement[];
  totalCount: number;
  editingId: string | null;
  onEdit: (movement: Movement) => void;
  onDelete: (id: string) => void;
  onResetFilters: () => void;
}

export function MovementList({
  movements,
  totalCount,
  editingId,
  onEdit,
  onDelete,
  onResetFilters,
}: MovementListProps) {
  if (totalCount === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-panel/60 px-6 py-8 text-center">
        <h3 className="inline-flex items-center justify-center gap-2 text-base font-bold text-text">
          <Wallet className="size-5 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
          <span>Aún no tienes movimientos registrados</span>
        </h3>
        <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
          Agrega tu primer ingreso o gasto diario arriba; todo se guarda al instante en tu
          dispositivo incluso sin conexión.
        </p>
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
          className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text transition-colors hover:bg-panel"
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
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </ul>
  );
}
