"use client";

import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import {
  getCategoriesByType,
  getCategoryById,
  getDefaultCategory,
  isCategoryMatchingType,
} from "@/lib/categories";
import { centsToInputValue, parseAmountToCents } from "@/lib/format";
import type { CategoryId, Movement, MovementDraft, MovementType } from "@/lib/types";

interface MovementFormProps {
  editingMovement: Movement | null;
  onSave: (draft: MovementDraft, editingId: string | null) => void;
  onCancelEdit: () => void;
  onDraftPreviewChange?: (draft: { type: MovementType; amountCents: number | null }) => void;
}

const EXPENSE_CONCEPT_CHIPS = ["Almuerzo", "Pasaje", "Copias", "Materiales"] as const;
const INCOME_CONCEPT_CHIPS = ["Beca semanal", "Mesada", "Venta", "Honorarios"] as const;
const QUICK_AMOUNTS = [50, 100, 200, 500] as const;

export function MovementForm({
  editingMovement,
  onSave,
  onCancelEdit,
  onDraftPreviewChange,
}: MovementFormProps) {
  const [type, setType] = useState<MovementType>(() => editingMovement?.type ?? "expense");
  const [concept, setConcept] = useState(() => editingMovement?.concept ?? "");
  const [rawAmount, setRawAmount] = useState(() =>
    editingMovement ? centsToInputValue(editingMovement.amountCents) : "",
  );
  const [category, setCategory] = useState<CategoryId>(
    () => editingMovement?.category ?? getDefaultCategory("expense"),
  );
  const [errors, setErrors] = useState<{ concept?: string; amount?: string }>({});

  const categories = getCategoriesByType(type);
  const selectedCategoryInfo = getCategoryById(category);
  const conceptChips = type === "expense" ? EXPENSE_CONCEPT_CHIPS : INCOME_CONCEPT_CHIPS;

  const emitPreview = (nextType: MovementType, nextRawAmount: string) => {
    onDraftPreviewChange?.({
      type: nextType,
      amountCents: parseAmountToCents(nextRawAmount),
    });
  };

  const handleTypeChange = (nextType: MovementType) => {
    setType(nextType);
    if (!isCategoryMatchingType(category, nextType)) {
      setCategory(getDefaultCategory(nextType));
    }
    emitPreview(nextType, rawAmount);
  };

  const handleAmountChange = (nextRaw: string) => {
    setRawAmount(nextRaw);
    if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
    emitPreview(type, nextRaw);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const nextErrors: { concept?: string; amount?: string } = {};
    const cleanConcept = concept.trim();
    if (cleanConcept.length === 0) {
      nextErrors.concept = "Escribe un concepto (ej. Transporte, copias o comida).";
    }

    const amountCents = parseAmountToCents(rawAmount);
    if (!amountCents) {
      nextErrors.amount = "Ingresa un monto mayor a $0.00 (hasta 2 decimales).";
    }

    if (nextErrors.concept || nextErrors.amount || !amountCents) {
      setErrors(nextErrors);
      return;
    }

    onSave(
      {
        concept: cleanConcept,
        amountCents,
        type,
        category,
      },
      editingMovement?.id ?? null,
    );

    if (!editingMovement) {
      setConcept("");
      setRawAmount("");
      setErrors({});
      emitPreview(type, "");
    }
  };

  const isEditing = Boolean(editingMovement);

  return (
    <section
      aria-label={isEditing ? "Editar movimiento" : "Registrar movimiento"}
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-text">
          {isEditing ? "Editar movimiento" : "Registrar movimiento"}
        </h2>
        {isEditing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="motion-press inline-flex min-h-11 items-center gap-1 rounded-xl border border-line-strong px-3 py-1.5 text-[13px] font-semibold text-muted hover:bg-panel hover:text-text"
          >
            <X className="size-4" strokeWidth={2} aria-hidden="true" />
            <span>Cancelar edición</span>
          </button>
        ) : null}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4" noValidate>
        <div role="group" aria-label="Tipo de movimiento" className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleTypeChange("expense")}
            aria-pressed={type === "expense"}
            className={[
              "motion-press min-h-11 rounded-xl border px-4 py-2.5 text-sm font-semibold",
              type === "expense"
                ? "border-amber bg-amber-soft text-amber-ink"
                : "border-line-strong bg-surface text-muted hover:bg-panel hover:text-text",
            ].join(" ")}
          >
            Gasto
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("income")}
            aria-pressed={type === "income"}
            className={[
              "motion-press min-h-11 rounded-xl border px-4 py-2.5 text-sm font-semibold",
              type === "income"
                ? "border-emerald bg-emerald-soft text-emerald-ink"
                : "border-line-strong bg-surface text-muted hover:bg-panel hover:text-text",
            ].join(" ")}
          >
            Ingreso
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="movement-concept"
              className="block text-[13px] font-semibold text-text"
            >
              Concepto
            </label>
            <input
              id="movement-concept"
              type="text"
              maxLength={80}
              value={concept}
              onChange={(e) => {
                setConcept(e.target.value);
                if (errors.concept) setErrors((prev) => ({ ...prev, concept: undefined }));
              }}
              placeholder={
                type === "expense"
                  ? "Ej. Pasaje, copias, desayuno..."
                  : "Ej. Beca semanal, apoyo..."
              }
              aria-invalid={errors.concept ? "true" : undefined}
              aria-describedby={errors.concept ? "movement-concept-error" : undefined}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-base text-text placeholder:text-muted"
            />
            {errors.concept ? (
              <p id="movement-concept-error" className="mt-1 text-[13px] font-medium text-danger">
                {errors.concept}
              </p>
            ) : null}

            <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Sugerencias de concepto">
              {conceptChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setConcept(chip);
                    if (errors.concept) setErrors((prev) => ({ ...prev, concept: undefined }));
                  }}
                  className="motion-press inline-flex min-h-11 items-center rounded-xl border border-line bg-panel/70 px-3 py-1.5 text-[13px] font-medium text-muted hover:bg-panel hover:text-text"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="movement-amount"
              className="block text-[13px] font-semibold text-text"
            >
              Monto (MXN)
            </label>
            <input
              id="movement-amount"
              type="text"
              inputMode="decimal"
              value={rawAmount}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="0.00"
              aria-invalid={errors.amount ? "true" : undefined}
              aria-describedby={errors.amount ? "movement-amount-error" : undefined}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-base font-medium text-text tabular-nums placeholder:text-muted"
            />
            {errors.amount ? (
              <p id="movement-amount-error" className="mt-1 text-[13px] font-medium text-danger">
                {errors.amount}
              </p>
            ) : null}
            <div className="mt-2 grid grid-cols-4 gap-1.5" role="group" aria-label="Montos rápidos">
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAmountChange(String(preset))}
                  className="motion-press inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line-strong bg-panel/70 px-2 py-1.5 text-[13px] font-semibold text-text tabular-nums hover:bg-panel"
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="movement-category"
              className="block text-[13px] font-semibold text-text"
            >
              Categoría
            </label>
            <select
              id="movement-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CategoryId)}
              className="mt-1.5 min-h-12 w-full rounded-xl border border-line-strong bg-surface px-3.5 py-2.5 text-base text-text"
            >
              {categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <p className="mt-2 text-[13px] text-muted">
              {selectedCategoryInfo.description}
            </p>
          </div>
        </div>

        <button
          type="submit"
          className={[
            "motion-press inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold",
            type === "income"
              ? "bg-btn-emerald text-btn-emerald-fg hover:bg-btn-emerald-hover"
              : "bg-btn-amber text-btn-amber-fg hover:bg-btn-amber-hover",
          ].join(" ")}
        >
          {isEditing ? (
            <>
              <Check className="size-4" strokeWidth={2.2} aria-hidden="true" />
              <span>Guardar cambios</span>
            </>
          ) : (
            <>
              <Plus className="size-4" strokeWidth={2.2} aria-hidden="true" />
              <span>{type === "income" ? "Registrar ingreso" : "Agregar gasto"}</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
}
