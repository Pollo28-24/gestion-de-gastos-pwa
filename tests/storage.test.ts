import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_APP_STATE,
  DEFAULT_BUDGET_LIMIT_CENTS,
  STORAGE_KEY,
  getStorageSnapshot,
  parsePersistedState,
  resetStorageMemoryCache,
  writeStorageState,
} from "@/lib/storage";

afterEach(() => {
  resetStorageMemoryCache();
  vi.unstubAllGlobals();
});

describe("storage.parsePersistedState", () => {
  it("retorna estado inicial con $2,000.00 MXN cuando no hay datos", () => {
    const state = parsePersistedState(null);
    expect(state.version).toBe(1);
    expect(state.budget.limitCents).toBe(DEFAULT_BUDGET_LIMIT_CENTS);
    expect(state.movements).toEqual([]);
    expect(state.notifications.enabled).toBe(false);
  });

  it("tolera JSON corrupto o estructura inválida sin lanzar excepciones", () => {
    expect(parsePersistedState("{json roto")).toEqual(DEFAULT_APP_STATE);
    expect(parsePersistedState(JSON.stringify({ version: 99 }))).toEqual(DEFAULT_APP_STATE);
  });

  it("filtra movimientos corruptos y corrige categorías incompatibles", () => {
    const raw = JSON.stringify({
      version: 1,
      budget: { limitCents: 150000, currency: "MXN", updatedAt: "2026-12-01T10:00:00Z" },
      movements: [
        {
          id: "ok-1",
          concept: "Camión",
          amountCents: 1500,
          type: "expense",
          category: "transporte",
          createdAt: "2026-12-01T10:00:00Z",
          updatedAt: "2026-12-01T10:00:00Z",
        },
        {
          id: "bad-amount",
          concept: "Inválido",
          amountCents: -50,
          type: "expense",
          category: "alimentos",
        },
        {
          id: "fix-cat",
          concept: "Beca",
          amountCents: 100000,
          type: "income",
          category: "alimentos", // categoría de gasto aplicada a ingreso
        },
      ],
      notifications: { enabled: true, lastNotifiedThreshold: 80 },
    });

    const parsed = parsePersistedState(raw);
    expect(parsed.budget.limitCents).toBe(150000);
    expect(parsed.movements).toHaveLength(2);
    expect(parsed.movements[0]?.category).toBe("transporte");
    expect(parsed.movements[1]?.category).toBe("mesada"); // fallback al tipo income
    expect(parsed.notifications).toEqual({ enabled: true, lastNotifiedThreshold: 80 });
  });
});

describe("storage persistence with mocked window.localStorage", () => {
  it("persiste y recupera datos sin pérdida y maneja fallo de escritura", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, val: string) => {
          store.set(key, val);
        },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    });

    const next = {
      ...DEFAULT_APP_STATE,
      budget: { ...DEFAULT_APP_STATE.budget, limitCents: 300_000 },
    };

    expect(writeStorageState(next)).toBe(true);
    expect(store.get(STORAGE_KEY)).toBeTruthy();

    resetStorageMemoryCache();
    expect(getStorageSnapshot().budget.limitCents).toBe(300_000);

    // Simular QuotaExceededError
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    });

    expect(writeStorageState(next)).toBe(false);
  });
});
