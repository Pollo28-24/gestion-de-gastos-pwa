"use client";

import { ArrowDownRight, ArrowUpRight, Pencil, Trash2 } from "lucide-react";
import { getCategoryById } from "@/lib/categories";
import { formatCurrency, formatShortDate } from "@/lib/format";
import type { Movement } from "@/lib/types";

interface MovementItemProps {
  movement: Movement;
  isEditing: boolean;
  isRecent?: boolean;
  onEdit: (movement: Movement) => void;
  onDelete: (id: string) => void;
}

export function MovementItem({
  movement,
  isEditing,
  isRecent = false,
  onEdit,
  onDelete,
}: MovementItemProps) {
  const category = getCategoryById(movement.category);
  const isIncome = movement.type === "income";

  return (
    <li
      className={[
        "motion-glyph-parent flex flex-col gap-3 px-4 py-3.5 transition-colors duration-150 sm:flex-row sm:items-center sm:justify-between sm:px-5",
        isRecent ? "motion-item-in" : "",
        isEditing ? "bg-emerald-soft/45" : "hover:bg-panel/50",
      ].join(" ")}
    >
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <span
          aria-hidden="true"
          className={[
            "motion-glyph-child mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl sm:mt-0",
            isIncome
              ? "bg-emerald-soft text-emerald-ink"
              : "bg-amber-soft text-amber-ink",
          ].join(" ")}
        >
          {isIncome ? (
            <ArrowUpRight className="size-4" strokeWidth={2.2} />
          ) : (
            <ArrowDownRight className="size-4" strokeWidth={2.2} />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="break-words text-sm font-semibold text-text">
            {movement.concept}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-muted">
            <span>{category.label}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatShortDate(movement.createdAt)}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <span
          className={[
            "text-base font-bold tabular-nums",
            isIncome ? "text-emerald-ink" : "text-danger-ink",
          ].join(" ")}
        >
          {isIncome ? "+" : "−"}
          {formatCurrency(movement.amountCents)}
        </span>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(movement)}
            aria-label={`Editar ${movement.concept}`}
            className="motion-press inline-flex size-11 items-center justify-center rounded-xl text-muted hover:bg-panel hover:text-text"
          >
            <Pencil className="size-4" strokeWidth={2} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(movement.id)}
            aria-label={`Eliminar ${movement.concept}`}
            className="motion-press inline-flex size-11 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger-ink"
          >
            <Trash2 className="size-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
}
