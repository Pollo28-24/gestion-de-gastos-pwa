import { describe, expect, it } from "vitest";
import {
  createSampleMovements,
  parseImportedBackupJson,
  serializeMovementsToCsv,
  serializeStateToJson,
} from "@/lib/backup";
import { DEFAULT_APP_STATE } from "@/lib/storage";

describe("backup.ts (ejemplos, JSON y CSV offline)", () => {
  it("crea movimientos de ejemplo válidos y consistentes", () => {
    const samples = createSampleMovements(1_700_000_000_000);
    expect(samples).toHaveLength(4);
    expect(samples.some((item) => item.type === "income")).toBe(true);
    expect(samples.some((item) => item.type === "expense")).toBe(true);
  });

  it("serializa y restaura respaldos JSON preservando preferencias locales de alertas", () => {
    const samples = createSampleMovements(1_700_000_000_000);
    const sourceState = {
      ...DEFAULT_APP_STATE,
      budget: {
        ...DEFAULT_APP_STATE.budget,
        limitCents: 350_000,
      },
      movements: samples,
      notifications: {
        enabled: false,
        lastNotifiedThreshold: null,
      },
    };

    const json = serializeStateToJson(sourceState, "2026-12-01T12:00:00.000Z");
    const result = parseImportedBackupJson(json, {
      enabled: true,
      lastNotifiedThreshold: 80,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.importedMovements).toBe(4);
    expect(result.state.budget.limitCents).toBe(350_000);
    expect(result.state.notifications).toEqual({
      enabled: true,
      lastNotifiedThreshold: null,
    });
  });

  it("rechaza respaldos corruptos o de versión incompatible", () => {
    const invalidJson = parseImportedBackupJson("{corrupto", {
      enabled: false,
      lastNotifiedThreshold: null,
    });
    expect(invalidJson.ok).toBe(false);

    const wrongVersion = parseImportedBackupJson(
      JSON.stringify({ version: 99, budget: { limitCents: 200_000 }, movements: [] }),
      { enabled: false, lastNotifiedThreshold: null },
    );
    expect(wrongVersion.ok).toBe(false);
  });

  it("exporta CSV con BOM UTF-8, escape RFC-4180 y protección ante fórmulas", () => {
    const csv = serializeMovementsToCsv([
      {
        id: "1",
        concept: '=HYPERLINK("bad"), café "especial"',
        amountCents: 12_345,
        type: "expense",
        category: "alimentos",
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ]);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Fecha ISO,Tipo,Categoría,Concepto,Monto MXN");
    expect(csv).toContain('"\'=HYPERLINK(""bad""), café ""especial"""');
    expect(csv).toContain("123.45");
  });
});
