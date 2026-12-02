"use client";

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { BudgetCard } from "@/components/budget-card";
import { Header } from "@/components/header";
import { MovementFilters } from "@/components/movement-filters";
import { MovementForm } from "@/components/movement-form";
import { MovementList } from "@/components/movement-list";
import { SummaryMetrics } from "@/components/summary-metrics";
import { DEFAULT_TOAST_DURATION_MS, useToast } from "@/components/toast-provider";
import { getCategoryById } from "@/lib/categories";
import {
  addMovementToState,
  calculateFinanceSummary,
  removeMovementFromState,
  restoreMovementInState,
  updateBudgetLimitInState,
  updateMovementInState,
} from "@/lib/finance";
import { formatCurrency } from "@/lib/format";
import {
  generateMovementId,
  getServerStorageSnapshot,
  getStorageSnapshot,
  subscribeStorage,
  writeStorageState,
} from "@/lib/storage";
import type { Movement, MovementDraft, MovementFilterType } from "@/lib/types";

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function ExpenseTrackerApp() {
  const state = useSyncExternalStore(
    subscribeStorage,
    getStorageSnapshot,
    getServerStorageSnapshot,
  );
  const { showToast } = useToast();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<MovementFilterType>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const formSectionRef = useRef<HTMLDivElement>(null);

  const summary = useMemo(
    () => calculateFinanceSummary(state.movements, state.budget.limitCents),
    [state.movements, state.budget.limitCents],
  );

  const editingMovement = useMemo(
    () => state.movements.find((item) => item.id === editingId) ?? null,
    [state.movements, editingId],
  );

  const counts = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of state.movements) {
      if (item.type === "income") income += 1;
      else expense += 1;
    }
    return {
      all: state.movements.length,
      income,
      expense,
    };
  }, [state.movements]);

  const filteredMovements = useMemo(() => {
    const query = normalizeSearch(searchQuery);
    return state.movements.filter((item) => {
      if (filterType !== "all" && item.type !== filterType) return false;
      if (!query) return true;
      const categoryLabel = getCategoryById(item.category).label;
      return normalizeSearch(`${item.concept} ${categoryLabel}`).includes(query);
    });
  }, [state.movements, filterType, searchQuery]);

  const handleSaveMovement = useCallback(
    (draft: MovementDraft, targetId: string | null) => {
      const current = getStorageSnapshot();
      const nowIso = new Date().toISOString();

      const nextState = targetId
        ? updateMovementInState(current, targetId, draft, nowIso)
        : addMovementToState(current, draft, generateMovementId(), nowIso);

      const nextSummary = calculateFinanceSummary(
        nextState.movements,
        nextState.budget.limitCents,
      );

      writeStorageState(nextState);

      if (targetId) {
        setEditingId(null);
      }

      if (draft.type === "income") {
        showToast({
          tone: "success",
          durationMs: DEFAULT_TOAST_DURATION_MS,
          title: targetId ? "Ingreso actualizado" : "Ingreso registrado",
          description: `${draft.concept} · +${formatCurrency(draft.amountCents)}`,
        });
      } else {
        const exceeded = nextSummary.alertLevel === "exceeded";
        showToast({
          tone: exceeded ? "danger" : "warning",
          durationMs: DEFAULT_TOAST_DURATION_MS,
          title: targetId
            ? "Gasto actualizado"
            : exceeded
              ? "Gasto registrado · Límite superado"
              : "Gasto registrado",
          description: `${draft.concept} · −${formatCurrency(draft.amountCents)}`,
        });
      }
    },
    [showToast],
  );

  const handleDeleteMovement = useCallback(
    (id: string) => {
      const current = getStorageSnapshot();
      const { nextState, removed, index } = removeMovementFromState(current, id);
      if (!removed) return;

      writeStorageState(nextState);
      if (editingId === id) {
        setEditingId(null);
      }

      showToast({
        tone: "danger",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: `delete:${removed.id}`,
        title: "Movimiento eliminado",
        description: `${removed.concept} · ${formatCurrency(removed.amountCents)}`,
        action: {
          label: "Deshacer",
          onClick: () => {
            const latest = getStorageSnapshot();
            const restored = restoreMovementInState(latest, removed, index);
            writeStorageState(restored);
            showToast({
              tone: "success",
              durationMs: DEFAULT_TOAST_DURATION_MS,
              dedupeKey: `delete:${removed.id}`,
              title: "Movimiento restaurado",
              description: removed.concept,
            });
          },
        },
      });
    },
    [editingId, showToast],
  );

  const handleUpdateBudget = useCallback(
    (limitCents: number) => {
      const current = getStorageSnapshot();
      const nextState = updateBudgetLimitInState(current, limitCents);
      writeStorageState(nextState);

      showToast({
        tone: "success",
        durationMs: DEFAULT_TOAST_DURATION_MS,
        dedupeKey: "budget:update",
        title: "Presupuesto actualizado",
        description: `Nuevo límite: ${formatCurrency(limitCents)}`,
      });
    },
    [showToast],
  );

  const handleStartEdit = useCallback((movement: Movement) => {
    setEditingId(movement.id);
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilterType("all");
    setSearchQuery("");
  }, []);

  return (
    <>
      <Header />

      <main
        id="contenido-principal"
        className="mx-auto w-full max-w-3xl flex-1 space-y-5 px-4 py-6 sm:px-6 sm:py-8"
      >
        <SummaryMetrics summary={summary} />

        <BudgetCard summary={summary} onUpdateBudget={handleUpdateBudget} />

        <div ref={formSectionRef}>
          <MovementForm
            key={editingMovement?.id ?? "new"}
            editingMovement={editingMovement}
            onSave={handleSaveMovement}
            onCancelEdit={() => setEditingId(null)}
          />
        </div>

        <section aria-label="Historial de movimientos" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-text">Historial de movimientos</h2>
          </div>

          <MovementFilters
            filterType={filterType}
            onFilterTypeChange={setFilterType}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            counts={counts}
          />

          <MovementList
            movements={filteredMovements}
            totalCount={state.movements.length}
            editingId={editingId}
            onEdit={handleStartEdit}
            onDelete={handleDeleteMovement}
            onResetFilters={handleResetFilters}
          />
        </section>
      </main>
    </>
  );
}
