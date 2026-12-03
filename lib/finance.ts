import { getCategoryById, getDefaultCategory, isCategoryMatchingType } from "@/lib/categories";
import type {
  BudgetAlertLevel,
  CategoryBreakdownItem,
  CategoryId,
  FinanceSummary,
  Movement,
  MovementDraft,
  MovementImpactProjection,
  MovementSortOrder,
  MovementType,
  NotificationThreshold,
  PeriodInsights,
  PersistedAppState,
} from "@/lib/types";

export interface ThresholdEvaluation {
  shouldNotify: boolean;
  triggeredThreshold: NotificationThreshold | null;
  nextNotifiedThreshold: NotificationThreshold | null;
}

export function calculateFinanceSummary(
  movements: readonly Movement[],
  budgetLimitCents: number,
): FinanceSummary {
  let totalIncomeCents = 0;
  let totalExpenseCents = 0;

  for (const movement of movements) {
    if (movement.type === "income") {
      totalIncomeCents += movement.amountCents;
    } else {
      totalExpenseCents += movement.amountCents;
    }
  }

  const safeLimit = budgetLimitCents > 0 ? budgetLimitCents : 0;
  const availableBalanceCents = safeLimit + totalIncomeCents - totalExpenseCents;
  const budgetRemainingCents = safeLimit - totalExpenseCents;

  const consumedPercentage =
    safeLimit > 0 ? (totalExpenseCents * 100) / safeLimit : 0;

  // Enteros exactos para evitar falsos disparos por coma flotante (ej. 79.999% -> 80%).
  const reached100 = safeLimit > 0 && totalExpenseCents >= safeLimit;
  const reached80 = safeLimit > 0 && totalExpenseCents * 100 >= safeLimit * 80;

  let alertLevel: BudgetAlertLevel = "normal";
  let activeThreshold: NotificationThreshold | null = null;

  if (reached100) {
    alertLevel = "exceeded";
    activeThreshold = 100;
  } else if (reached80) {
    alertLevel = "warning";
    activeThreshold = 80;
  }

  return {
    totalIncomeCents,
    totalExpenseCents,
    budgetLimitCents: safeLimit,
    availableBalanceCents,
    budgetRemainingCents,
    consumedPercentage,
    progressWidthPercent: Math.min(100, Math.max(0, consumedPercentage)),
    alertLevel,
    activeThreshold,
  };
}

/**
 * Determina si corresponde disparar una notificación nativa sin repetir avisos
 * dentro de la misma banda de umbral (80% o 100%).
 */
export function evaluateThresholdNotification(
  prevNotifiedThreshold: NotificationThreshold | null,
  summary: FinanceSummary,
): ThresholdEvaluation {
  const current = summary.activeThreshold;

  if (current === null) {
    return {
      shouldNotify: false,
      triggeredThreshold: null,
      nextNotifiedThreshold: null,
    };
  }

  if (current === 100) {
    if (prevNotifiedThreshold === 100) {
      return {
        shouldNotify: false,
        triggeredThreshold: null,
        nextNotifiedThreshold: 100,
      };
    }

    return {
      shouldNotify: true,
      triggeredThreshold: 100,
      nextNotifiedThreshold: 100,
    };
  }

  // current === 80
  if (prevNotifiedThreshold === null) {
    return {
      shouldNotify: true,
      triggeredThreshold: 80,
      nextNotifiedThreshold: 80,
    };
  }

  return {
    shouldNotify: false,
    triggeredThreshold: null,
    nextNotifiedThreshold: 80,
  };
}

function normalizeDraft(draft: MovementDraft): MovementDraft {
  const concept = draft.concept.trim().slice(0, 80);
  const category = isCategoryMatchingType(draft.category, draft.type)
    ? draft.category
    : getDefaultCategory(draft.type);

  return {
    concept,
    amountCents: Math.max(1, Math.round(draft.amountCents)),
    type: draft.type,
    category,
  };
}

export function addMovementToState(
  state: PersistedAppState,
  draft: MovementDraft,
  id: string,
  nowIso: string = new Date().toISOString(),
): PersistedAppState {
  const clean = normalizeDraft(draft);
  const nextMovement: Movement = {
    id,
    ...clean,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return {
    ...state,
    movements: [nextMovement, ...state.movements],
  };
}

export function updateMovementInState(
  state: PersistedAppState,
  id: string,
  draft: MovementDraft,
  nowIso: string = new Date().toISOString(),
): PersistedAppState {
  const clean = normalizeDraft(draft);
  return {
    ...state,
    movements: state.movements.map((item) =>
      item.id === id
        ? {
            ...item,
            ...clean,
            updatedAt: nowIso,
          }
        : item,
    ),
  };
}

export function removeMovementFromState(
  state: PersistedAppState,
  id: string,
): { nextState: PersistedAppState; removed: Movement | null; index: number } {
  const index = state.movements.findIndex((item) => item.id === id);
  if (index === -1) {
    return { nextState: state, removed: null, index: -1 };
  }

  const removed = state.movements[index];
  return {
    nextState: {
      ...state,
      movements: state.movements.filter((item) => item.id !== id),
    },
    removed,
    index,
  };
}

export function restoreMovementInState(
  state: PersistedAppState,
  movement: Movement,
  preferredIndex: number,
): PersistedAppState {
  if (state.movements.some((item) => item.id === movement.id)) {
    return state;
  }

  const nextMovements = [...state.movements];
  const clampedIndex = Math.max(0, Math.min(preferredIndex, nextMovements.length));
  nextMovements.splice(clampedIndex, 0, movement);

  return {
    ...state,
    movements: nextMovements,
  };
}

export function updateBudgetLimitInState(
  state: PersistedAppState,
  limitCents: number,
  nowIso: string = new Date().toISOString(),
): PersistedAppState {
  return {
    ...state,
    budget: {
      limitCents: Math.max(100, Math.round(limitCents)),
      currency: "MXN",
      updatedAt: nowIso,
    },
  };
}

export function replaceMovementsInState(
  state: PersistedAppState,
  movements: Movement[],
): PersistedAppState {
  return {
    ...state,
    movements,
  };
}

/**
 * Agrupa los gastos por categoría ordenados de mayor a menor impacto.
 */
export function calculateCategoryBreakdown(
  movements: readonly Movement[],
  budgetLimitCents: number,
): CategoryBreakdownItem[] {
  const grouped = new Map<CategoryId, { totalCents: number; count: number }>();
  let totalExpenseCents = 0;

  for (const item of movements) {
    if (item.type !== "expense") continue;
    totalExpenseCents += item.amountCents;
    const prev = grouped.get(item.category);
    if (prev) {
      prev.totalCents += item.amountCents;
      prev.count += 1;
    } else {
      grouped.set(item.category, { totalCents: item.amountCents, count: 1 });
    }
  }

  if (totalExpenseCents === 0) return [];

  const safeLimit = budgetLimitCents > 0 ? budgetLimitCents : 0;
  const rows: CategoryBreakdownItem[] = [];

  for (const [categoryId, stats] of grouped.entries()) {
    rows.push({
      categoryId,
      label: getCategoryById(categoryId).label,
      totalCents: stats.totalCents,
      count: stats.count,
      percentageOfExpenses: (stats.totalCents * 100) / totalExpenseCents,
      percentageOfBudget: safeLimit > 0 ? (stats.totalCents * 100) / safeLimit : 0,
    });
  }

  rows.sort((a, b) => {
    if (b.totalCents !== a.totalCents) return b.totalCents - a.totalCents;
    return a.label.localeCompare(b.label, "es");
  });

  return rows;
}

export function sortMovements(
  movements: readonly Movement[],
  order: MovementSortOrder,
): Movement[] {
  if (order === "recent") {
    return [...movements];
  }

  return [...movements].sort((a, b) => {
    const diff =
      order === "highest"
        ? b.amountCents - a.amountCents
        : a.amountCents - b.amountCents;
    if (diff !== 0) return diff;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

export function calculatePeriodInsights(
  movements: readonly Movement[],
  budgetLimitCents: number,
): PeriodInsights {
  let expenseCount = 0;
  let incomeCount = 0;
  let totalExpenseCents = 0;
  let largestExpense: PeriodInsights["largestExpense"] = null;

  for (const item of movements) {
    if (item.type === "income") {
      incomeCount += 1;
      continue;
    }

    expenseCount += 1;
    totalExpenseCents += item.amountCents;
    if (!largestExpense || item.amountCents > largestExpense.amountCents) {
      largestExpense = {
        concept: item.concept,
        amountCents: item.amountCents,
        category: item.category,
      };
    }
  }

  const safeLimit = budgetLimitCents > 0 ? budgetLimitCents : 0;
  const threshold80Cents = Math.round(safeLimit * 0.8);

  return {
    movementCount: movements.length,
    expenseCount,
    incomeCount,
    averageExpenseCents:
      expenseCount > 0 ? Math.round(totalExpenseCents / expenseCount) : 0,
    largestExpense,
    remainingBefore80Cents: Math.max(0, threshold80Cents - totalExpenseCents),
  };
}

/**
 * Simula el impacto financiero antes de guardar un nuevo movimiento o editar uno existente.
 */
export function projectMovementImpact(
  movements: readonly Movement[],
  budgetLimitCents: number,
  draftType: MovementType,
  draftAmountCents: number,
  editingId: string | null = null,
): MovementImpactProjection {
  const current = calculateFinanceSummary(movements, budgetLimitCents);
  const safeAmount = Number.isFinite(draftAmountCents) && draftAmountCents > 0
    ? Math.round(draftAmountCents)
    : 0;

  const baseMovements = editingId
    ? movements.filter((item) => item.id !== editingId)
    : movements;

  const simulatedList: Movement[] =
    safeAmount > 0
      ? [
          ...baseMovements,
          {
            id: "__preview__",
            concept: "Vista previa",
            amountCents: safeAmount,
            type: draftType,
            category: getDefaultCategory(draftType),
            createdAt: "",
            updatedAt: "",
          },
        ]
      : [...baseMovements];

  const projected = calculateFinanceSummary(simulatedList, budgetLimitCents);

  return {
    currentBalanceCents: current.availableBalanceCents,
    projectedBalanceCents: projected.availableBalanceCents,
    currentPercentage: current.consumedPercentage,
    projectedPercentage: projected.consumedPercentage,
    projectedLevel: projected.alertLevel,
    willCross80:
      current.activeThreshold === null && projected.activeThreshold === 80,
    willCross100:
      current.activeThreshold !== 100 && projected.activeThreshold === 100,
  };
}
