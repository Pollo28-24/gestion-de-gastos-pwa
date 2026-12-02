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
      <div className="rounded-2xl border border-dashed border-line-strong bg-panel/60 px-6 py-10 text-center">
        <span
          aria-hidden="true"
          className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-surface text-emerald-ink"
        >
          <Wallet className="size-5" strokeWidth={2} />
        </span>
        <h3 className="mt-3 text-base font-bold text-text">
          Aún no tienes movimientos registrados
        </h3>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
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
