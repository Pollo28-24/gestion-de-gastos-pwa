import { describe, expect, it } from "vitest";
import {
  addMovementToState,
  calculateCategoryBreakdown,
  calculateFinanceSummary,
  calculatePeriodInsights,
  evaluateThresholdNotification,
  projectMovementImpact,
  removeMovementFromState,
  replaceMovementsInState,
  restoreMovementInState,
  sortMovements,
  updateBudgetLimitInState,
  updateMovementInState,
} from "@/lib/finance";
import { DEFAULT_APP_STATE } from "@/lib/storage";
import { parseAmountToCents } from "@/lib/format";

describe("format.parseAmountToCents", () => {
  it("convierte enteros y decimales exactamente a centavos sin error flotante", () => {
    expect(parseAmountToCents("0.1")).toBe(10);
    expect(parseAmountToCents("0.2")).toBe(20);
    expect(parseAmountToCents("1,250.50")).toBe(125050);
    expect(parseAmountToCents("2000")).toBe(200000);
  });

  it("rechaza valores nulos, negativos, cero o con más de 2 decimales", () => {
    expect(parseAmountToCents("")).toBeNull();
    expect(parseAmountToCents("0")).toBeNull();
    expect(parseAmountToCents("-10")).toBeNull();
    expect(parseAmountToCents("12.345")).toBeNull();
    expect(parseAmountToCents("abc")).toBeNull();
  });
});

describe("finance.calculateFinanceSummary (Opción A aprobada)", () => {
  it("calcula ingresos, egresos, saldo disponible y porcentaje sin errores de coma flotante", () => {
    let state = DEFAULT_APP_STATE;
    state = addMovementToState(
      state,
      { concept: "Beca", amountCents: 50_000, type: "income", category: "beca" },
      "1",
    );
    state = addMovementToState(
      state,
      { concept: "Pasajes", amountCents: 10, type: "expense", category: "transporte" },
      "2",
    );
    state = addMovementToState(
      state,
      { concept: "Copias", amountCents: 20, type: "expense", category: "copias" },
      "3",
    );

    const summary = calculateFinanceSummary(state.movements, state.budget.limitCents);
    expect(summary.totalIncomeCents).toBe(50_000);
    expect(summary.totalExpenseCents).toBe(30); // $0.30 exactos
    // Saldo Disponible = Presupuesto ($2,000) + Ingresos ($500) - Egresos ($0.30) = $2,499.70
    expect(summary.availableBalanceCents).toBe(249_970);
    expect(summary.alertLevel).toBe("normal");
    expect(summary.activeThreshold).toBeNull();
  });

  it("detecta con precisión el umbral exacto del 80% y el 100%", () => {
    // 79.9995% sobre $2,000.00 ($1,599.99 = 159999 centavos) NO debe disparar 80%
    const justBelow = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "Casi 80%",
          amountCents: 159_999,
          type: "expense",
          category: "otros_gastos",
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ],
      200_000,
    );
    expect(justBelow.alertLevel).toBe("normal");
    expect(justBelow.activeThreshold).toBeNull();

    // Exacto 80% ($1,600.00)
    const exact80 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "Materiales",
          amountCents: 160_000,
          type: "expense",
          category: "materiales",
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ],
      200_000,
    );
    expect(exact80.consumedPercentage).toBe(80);
    expect(exact80.alertLevel).toBe("warning");
    expect(exact80.activeThreshold).toBe(80);

    // Excedido 110% ($2,200.00)
    const over100 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "Supermercado",
          amountCents: 220_000,
          type: "expense",
          category: "alimentos",
          createdAt: "2026-12-01T00:00:00Z",
          updatedAt: "2026-12-01T00:00:00Z",
        },
      ],
      200_000,
    );
    expect(over100.consumedPercentage).toBe(110);
    expect(over100.progressWidthPercent).toBe(100);
    expect(over100.alertLevel).toBe("exceeded");
    expect(over100.activeThreshold).toBe(100);
  });

  it("permite editar, eliminar y restaurar movimientos manteniendo orden e integridad", () => {
    let state = addMovementToState(
      DEFAULT_APP_STATE,
      { concept: "Comida", amountCents: 12_000, type: "expense", category: "alimentos" },
      "m1",
    );
    state = updateMovementInState(state, "m1", {
      concept: "Desayuno",
      amountCents: 9_500,
      type: "expense",
      category: "alimentos",
    });
    expect(state.movements[0]?.concept).toBe("Desayuno");
    expect(state.movements[0]?.amountCents).toBe(9_500);

    const { nextState, removed, index } = removeMovementFromState(state, "m1");
    expect(removed?.id).toBe("m1");
    expect(nextState.movements).toHaveLength(0);

    const restored = restoreMovementInState(nextState, removed!, index);
    expect(restored.movements).toHaveLength(1);
    expect(restored.movements[0]?.concept).toBe("Desayuno");

    const updatedBudget = updateBudgetLimitInState(restored, 350_000);
    expect(updatedBudget.budget.limitCents).toBe(350_000);
  });
});

describe("finance.evaluateThresholdNotification (deduplicación 80% / 100%)", () => {
  it("dispara al cruzar 80%, evita duplicados en 85%, dispara al cruzar 100% y se re-arma al bajar", () => {
    const s70 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "A",
          amountCents: 140_000,
          type: "expense",
          category: "alimentos",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );
    expect(evaluateThresholdNotification(null, s70)).toEqual({
      shouldNotify: false,
      triggeredThreshold: null,
      nextNotifiedThreshold: null,
    });

    const s80 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "A",
          amountCents: 160_000,
          type: "expense",
          category: "alimentos",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );
    expect(evaluateThresholdNotification(null, s80)).toEqual({
      shouldNotify: true,
      triggeredThreshold: 80,
      nextNotifiedThreshold: 80,
    });

    // Segundo gasto dentro de la banda 80%–99.9% NO debe duplicar
    const s90 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "A",
          amountCents: 180_000,
          type: "expense",
          category: "alimentos",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );
    expect(evaluateThresholdNotification(80, s90)).toEqual({
      shouldNotify: false,
      triggeredThreshold: null,
      nextNotifiedThreshold: 80,
    });

    // Cruza 100% sí dispara notificación de límite superado
    const s105 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "A",
          amountCents: 210_000,
          type: "expense",
          category: "alimentos",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );
    expect(evaluateThresholdNotification(80, s105)).toEqual({
      shouldNotify: true,
      triggeredThreshold: 100,
      nextNotifiedThreshold: 100,
    });

    // Sigue en 120% -> sin duplicado
    expect(evaluateThresholdNotification(100, s105)).toEqual({
      shouldNotify: false,
      triggeredThreshold: null,
      nextNotifiedThreshold: 100,
    });

    // Si baja por debajo de 80%, se re-arma a null
    expect(evaluateThresholdNotification(100, s70)).toEqual({
      shouldNotify: false,
      triggeredThreshold: null,
      nextNotifiedThreshold: null,
    });
  });

  it("calcula el desglose de gastos por categoría ordenado descendente", () => {
    const items = [
      {
        id: "1",
        concept: "Beca",
        amountCents: 100_000,
        type: "income" as const,
        category: "beca" as const,
        createdAt: "x",
        updatedAt: "x",
      },
      {
        id: "2",
        concept: "Desayuno",
        amountCents: 15_000,
        type: "expense" as const,
        category: "alimentos" as const,
        createdAt: "x",
        updatedAt: "x",
      },
      {
        id: "3",
        concept: "Camión",
        amountCents: 5_000,
        type: "expense" as const,
        category: "transporte" as const,
        createdAt: "x",
        updatedAt: "x",
      },
      {
        id: "4",
        concept: "Cena",
        amountCents: 25_000,
        type: "expense" as const,
        category: "alimentos" as const,
        createdAt: "x",
        updatedAt: "x",
      },
    ];

    const breakdown = calculateCategoryBreakdown(items, 200_000);
    expect(breakdown).toHaveLength(2);
    expect(breakdown[0]?.categoryId).toBe("alimentos");
    expect(breakdown[0]?.totalCents).toBe(40_000);
    expect(breakdown[0]?.count).toBe(2);
    expect(Math.round(breakdown[0]?.percentageOfExpenses ?? 0)).toBe(89);
    expect(breakdown[1]?.categoryId).toBe("transporte");
    expect(breakdown[1]?.totalCents).toBe(5_000);

    const cleared = replaceMovementsInState(
      { ...DEFAULT_APP_STATE, movements: items },
      [],
    );
    expect(cleared.movements).toEqual([]);
  });

  it("calcula panorama del periodo, ordena movimientos y proyecta impacto antes de guardar", () => {
    const items = [
      {
        id: "1",
        concept: "Pasajes",
        amountCents: 10_000,
        type: "expense" as const,
        category: "transporte" as const,
        createdAt: "2026-12-01T10:00:00Z",
        updatedAt: "2026-12-01T10:00:00Z",
      },
      {
        id: "2",
        concept: "Materiales",
        amountCents: 140_000,
        type: "expense" as const,
        category: "materiales" as const,
        createdAt: "2026-12-02T10:00:00Z",
        updatedAt: "2026-12-02T10:00:00Z",
      },
    ];

    const insights = calculatePeriodInsights(items, 200_000);
    expect(insights.averageExpenseCents).toBe(75_000);
    expect(insights.largestExpense?.concept).toBe("Materiales");
    expect(insights.remainingBefore80Cents).toBe(10_000); // 160k - 150k

    const highestFirst = sortMovements(items, "highest");
    expect(highestFirst[0]?.id).toBe("2");
    const lowestFirst = sortMovements(items, "lowest");
    expect(lowestFirst[0]?.id).toBe("1");

    const cross80 = projectMovementImpact(items, 200_000, "expense", 15_000);
    expect(cross80.willCross80).toBe(true);
    expect(cross80.willCross100).toBe(false);
    expect(cross80.projectedPercentage).toBe(82.5);

    const cross100OnEdit = projectMovementImpact(items, 200_000, "expense", 195_000, "2");
    expect(cross100OnEdit.willCross100).toBe(true);
    expect(cross100OnEdit.projectedBalanceCents).toBe(-5_000);
  });
});
