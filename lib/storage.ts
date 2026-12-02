import { getDefaultCategory, isCategoryMatchingType, isValidCategoryId } from "@/lib/categories";
import type {
  Movement,
  MovementType,
  NotificationThreshold,
  PersistedAppState,
} from "@/lib/types";

export const STORAGE_KEY = "gastos_pwa:state:v1";
export const DEFAULT_BUDGET_LIMIT_CENTS = 200_000; // $2,000.00 MXN

const DEFAULT_TIMESTAMP = "2026-01-01T00:00:00.000Z";

export const DEFAULT_APP_STATE: PersistedAppState = {
  version: 1,
  budget: {
    limitCents: DEFAULT_BUDGET_LIMIT_CENTS,
    currency: "MXN",
    updatedAt: DEFAULT_TIMESTAMP,
  },
  movements: [],
  notifications: {
    enabled: false,
    lastNotifiedThreshold: null,
  },
};

let cachedRaw: string | null | undefined;
let cachedState: PersistedAppState = DEFAULT_APP_STATE;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidMovementType(value: unknown): value is MovementType {
  return value === "income" || value === "expense";
}

function parseMovement(raw: unknown): Movement | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== "string" || raw.id.length === 0) return null;
  if (typeof raw.concept !== "string" || raw.concept.trim().length === 0) return null;
  if (!isValidMovementType(raw.type)) return null;

  const amount = Number(raw.amountCents);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const category =
    isValidCategoryId(raw.category) && isCategoryMatchingType(raw.category, raw.type)
      ? raw.category
      : getDefaultCategory(raw.type);

  const createdAt =
    typeof raw.createdAt === "string" && raw.createdAt.length > 0
      ? raw.createdAt
      : DEFAULT_TIMESTAMP;
  const updatedAt =
    typeof raw.updatedAt === "string" && raw.updatedAt.length > 0
      ? raw.updatedAt
      : createdAt;

  return {
    id: raw.id,
    concept: raw.concept.trim().slice(0, 80),
    amountCents: Math.round(amount),
    type: raw.type,
    category,
    createdAt,
    updatedAt,
  };
}

function parseThreshold(value: unknown): NotificationThreshold | null {
  return value === 80 || value === 100 ? value : null;
}

export function migrateState(parsed: unknown): PersistedAppState {
  if (!isRecord(parsed)) return DEFAULT_APP_STATE;

  // Esquema v1
  if (parsed.version === 1) {
    const rawBudget = isRecord(parsed.budget) ? parsed.budget : {};
    const limitCents = Number(rawBudget.limitCents);
    const validLimit =
      Number.isFinite(limitCents) && limitCents > 0
        ? Math.round(limitCents)
        : DEFAULT_BUDGET_LIMIT_CENTS;

    const rawMovements = Array.isArray(parsed.movements) ? parsed.movements : [];
    const movements = rawMovements
      .map(parseMovement)
      .filter((item): item is Movement => item !== null);

    const rawNotif = isRecord(parsed.notifications) ? parsed.notifications : {};

    return {
      version: 1,
      budget: {
        limitCents: validLimit,
        currency: "MXN",
        updatedAt:
          typeof rawBudget.updatedAt === "string" && rawBudget.updatedAt.length > 0
            ? rawBudget.updatedAt
            : DEFAULT_TIMESTAMP,
      },
      movements,
      notifications: {
        enabled: rawNotif.enabled === true,
        lastNotifiedThreshold: parseThreshold(rawNotif.lastNotifiedThreshold),
      },
    };
  }

  return DEFAULT_APP_STATE;
}

export function parsePersistedState(raw: string | null): PersistedAppState {
  if (!raw) return DEFAULT_APP_STATE;

  try {
    const parsed: unknown = JSON.parse(raw);
    return migrateState(parsed);
  } catch {
    return DEFAULT_APP_STATE;
  }
}

export function getStorageSnapshot(): PersistedAppState {
  if (typeof window === "undefined") {
    return DEFAULT_APP_STATE;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedState = parsePersistedState(raw);
    }
    return cachedState;
  } catch {
    return cachedState;
  }
}

export function getServerStorageSnapshot(): PersistedAppState {
  return DEFAULT_APP_STATE;
}

export function writeStorageState(nextState: PersistedAppState): boolean {
  const serialized = JSON.stringify(nextState);
  cachedRaw = serialized;
  cachedState = nextState;

  let persisted = false;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
      persisted = true;
    } catch {
      persisted = false;
    }
  }

  for (const listener of listeners) {
    listener();
  }

  return persisted;
}

export function subscribeStorage(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY && event.key !== null) return;
    cachedRaw = undefined;
    listener();
  };

  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function generateMovementId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mov_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Permite reiniciar caché en memoria durante pruebas unitarias.
 */
export function resetStorageMemoryCache(): void {
  cachedRaw = undefined;
  cachedState = DEFAULT_APP_STATE;
}
