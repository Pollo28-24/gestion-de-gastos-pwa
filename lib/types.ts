export type MovementType = "income" | "expense";

export type CategoryId =
  | "transporte"
  | "alimentos"
  | "copias"
  | "materiales"
  | "servicios"
  | "salud"
  | "ocio"
  | "otros_gastos"
  | "beca"
  | "mesada"
  | "salario"
  | "venta"
  | "otros_ingresos";

export interface CategoryOption {
  id: CategoryId;
  label: string;
  type: MovementType;
  description: string;
}

export interface Movement {
  id: string;
  concept: string;
  /** Almacenado en centavos enteros para evitar errores de punto flotante (ej. $150.50 -> 15050). */
  amountCents: number;
  type: MovementType;
  category: CategoryId;
  createdAt: string;
  updatedAt: string;
}

export interface MovementDraft {
  concept: string;
  amountCents: number;
  type: MovementType;
  category: CategoryId;
}

export interface BudgetConfig {
  /** Límite configurado en centavos (ej. $2,000.00 MXN -> 200000). */
  limitCents: number;
  currency: "MXN";
  updatedAt: string;
}

export type NotificationThreshold = 80 | 100;

export interface NotificationState {
  enabled: boolean;
  lastNotifiedThreshold: NotificationThreshold | null;
}

export interface PersistedAppState {
  version: 1;
  budget: BudgetConfig;
  movements: Movement[];
  notifications: NotificationState;
}

export type BudgetAlertLevel = "normal" | "warning" | "exceeded";

export interface FinanceSummary {
  totalIncomeCents: number;
  totalExpenseCents: number;
  budgetLimitCents: number;
  /** Saldo disponible = Presupuesto límite + Total Ingresos - Total Egresos (Opción A aprobada). */
  availableBalanceCents: number;
  /** Restante respecto al límite de gasto (Presupuesto límite - Total Egresos). */
  budgetRemainingCents: number;
  /** Porcentaje consumido exacto respecto al presupuesto (puede superar 100). */
  consumedPercentage: number;
  /** Porcentaje acotado en [0, 100] para el ancho visual de la barra. */
  progressWidthPercent: number;
  alertLevel: BudgetAlertLevel;
  activeThreshold: NotificationThreshold | null;
}

export type AppSection = "resumen" | "registrar" | "movimientos" | "presupuesto";

export type MovementSortOrder = "recent" | "highest" | "lowest";

export type MovementFilterType = "all" | MovementType;

export type MovementFilterCategory = "all" | CategoryId;

export interface CategoryBreakdownItem {
  categoryId: CategoryId;
  label: string;
  totalCents: number;
  count: number;
  percentageOfExpenses: number;
  percentageOfBudget: number;
}

export interface PeriodInsights {
  movementCount: number;
  expenseCount: number;
  incomeCount: number;
  averageExpenseCents: number;
  largestExpense: { concept: string; amountCents: number; category: CategoryId } | null;
  remainingBefore80Cents: number;
}

export interface MovementImpactProjection {
  currentBalanceCents: number;
  projectedBalanceCents: number;
  currentPercentage: number;
  projectedPercentage: number;
  projectedLevel: BudgetAlertLevel;
  willCross80: boolean;
  willCross100: boolean;
}
