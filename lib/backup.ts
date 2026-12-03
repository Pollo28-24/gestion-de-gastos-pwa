import { getCategoryById } from "@/lib/categories";
import { migrateState } from "@/lib/storage";
import type { Movement, NotificationState, PersistedAppState } from "@/lib/types";

export interface BackupPayload {
  app: "Gestión de Gastos";
  version: 1;
  exportedAt: string;
  budget: PersistedAppState["budget"];
  movements: Movement[];
  notifications: NotificationState;
}

export type ImportBackupResult =
  | {
      ok: true;
      state: PersistedAppState;
      importedMovements: number;
    }
  | {
      ok: false;
      error: string;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Genera 4 movimientos de ejemplo realistas para explorar la app sin esperar entradas manuales.
 */
export function createSampleMovements(nowMs: number = Date.now()): Movement[] {
  const toIso = (offsetMinutes: number) =>
    new Date(nowMs - offsetMinutes * 60_000).toISOString();

  return [
    {
      id: `sample_beca_${nowMs}`,
      concept: "Beca semanal",
      amountCents: 50_000,
      type: "income",
      category: "beca",
      createdAt: toIso(180),
      updatedAt: toIso(180),
    },
    {
      id: `sample_almuerzo_${nowMs}`,
      concept: "Almuerzo universitario",
      amountCents: 8_500,
      type: "expense",
      category: "alimentos",
      createdAt: toIso(120),
      updatedAt: toIso(120),
    },
    {
      id: `sample_transporte_${nowMs}`,
      concept: "Pasaje metro y autobús",
      amountCents: 6_500,
      type: "expense",
      category: "transporte",
      createdAt: toIso(60),
      updatedAt: toIso(60),
    },
    {
      id: `sample_copias_${nowMs}`,
      concept: "Copias e impresiones de apuntes",
      amountCents: 4_500,
      type: "expense",
      category: "copias",
      createdAt: toIso(15),
      updatedAt: toIso(15),
    },
  ];
}

export function serializeStateToJson(
  state: PersistedAppState,
  exportedAt: string = new Date().toISOString(),
): string {
  const payload: BackupPayload = {
    app: "Gestión de Gastos",
    version: state.version,
    exportedAt,
    budget: state.budget,
    movements: state.movements,
    notifications: state.notifications,
  };

  return JSON.stringify(payload, null, 2);
}

export function parseImportedBackupJson(
  rawText: string,
  currentNotifications: NotificationState,
): ImportBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: "El archivo no contiene JSON válido.",
    };
  }

  if (!isRecord(parsed) || parsed.version !== 1 || !Array.isArray(parsed.movements) || !isRecord(parsed.budget)) {
    return {
      ok: false,
      error: "El archivo no tiene el formato de respaldo de Gestión de Gastos.",
    };
  }

  const limitCents = Number(parsed.budget.limitCents);
  if (!Number.isFinite(limitCents) || limitCents <= 0) {
    return {
      ok: false,
      error: "El respaldo tiene un presupuesto límite inválido.",
    };
  }

  const migrated = migrateState(parsed);
  const nextState: PersistedAppState = {
    ...migrated,
    notifications: {
      enabled: currentNotifications.enabled,
      lastNotifiedThreshold: null,
    },
  };

  return {
    ok: true,
    state: nextState,
    importedMovements: nextState.movements.length,
  };
}

function sanitizeFormulaCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function escapeCsvCell(value: string): string {
  const safe = sanitizeFormulaCell(value);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function serializeMovementsToCsv(movements: readonly Movement[]): string {
  const header = ["Fecha ISO", "Tipo", "Categoría", "Concepto", "Monto MXN"];
  const lines = [header.map(escapeCsvCell).join(",")];

  for (const item of movements) {
    const typeLabel = item.type === "income" ? "Ingreso" : "Gasto";
    const categoryLabel = getCategoryById(item.category).label;
    const amountString = (item.amountCents / 100).toFixed(2);
    lines.push(
      [
        item.createdAt,
        typeLabel,
        categoryLabel,
        item.concept,
        amountString,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  // BOM UTF-8 para abrir caracteres en español sin distorsión en Excel/LibreOffice.
  return `\uFEFF${lines.join("\r\n")}`;
}
