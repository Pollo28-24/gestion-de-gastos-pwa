import { afterEach, describe, expect, it, vi } from "vitest";
import { calculateFinanceSummary } from "@/lib/finance";
import {
  buildBudgetNotificationPayload,
  dispatchBudgetAlertViaServiceWorker,
  getNotificationPermissionStatus,
  requestBudgetPermission,
} from "@/lib/notifications";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("notifications.buildBudgetNotificationPayload", () => {
  it("genera el mensaje correcto al 80% y al 100%", () => {
    const s85 = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "Materiales",
          amountCents: 170_000,
          type: "expense",
          category: "materiales",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );

    const p80 = buildBudgetNotificationPayload(80, s85);
    expect(p80.title).toContain("Alerta de presupuesto");
    expect(p80.body).toContain("85%");
    expect(p80.tag).toBe("budget-threshold-alert");

    const s105 = calculateFinanceSummary(
      [
        {
          id: "2",
          concept: "Renta",
          amountCents: 210_000,
          type: "expense",
          category: "servicios",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );

    const p100 = buildBudgetNotificationPayload(100, s105);
    expect(p100.title).toContain("Presupuesto superado");
    expect(p100.body).toContain("105%");
  });
});

describe("notifications.safe browser handling", () => {
  it("no falla si el entorno no soporta Notification API", async () => {
    expect(getNotificationPermissionStatus()).toBe("unsupported");
    expect(await requestBudgetPermission()).toBe("unsupported");

    const summary = calculateFinanceSummary([], 200_000);
    const res = await dispatchBudgetAlertViaServiceWorker(80, summary);
    expect(res).toEqual({
      dispatched: false,
      via: "none",
      reason: "unsupported",
    });
  });

  it("no bloquea si el usuario denegó el permiso", async () => {
    vi.stubGlobal("window", {
      Notification: {
        permission: "denied",
        requestPermission: async () => "denied",
      },
    });
    vi.stubGlobal("navigator", {
      serviceWorker: {},
    });

    expect(getNotificationPermissionStatus()).toBe("denied");
    const summary = calculateFinanceSummary([], 200_000);
    const res = await dispatchBudgetAlertViaServiceWorker(80, summary);
    expect(res).toEqual({
      dispatched: false,
      via: "none",
      reason: "permission_not_granted",
    });
  });

  it("envía SHOW_BUDGET_ALERT al Service Worker activo cuando hay permiso granted", async () => {
    const postMessage = vi.fn();
    vi.stubGlobal("window", {
      Notification: {
        permission: "granted",
        requestPermission: async () => "granted",
      },
    });
    vi.stubGlobal("navigator", {
      serviceWorker: {
        getRegistration: async () => ({
          active: { postMessage },
        }),
      },
    });

    const summary = calculateFinanceSummary(
      [
        {
          id: "1",
          concept: "Copias",
          amountCents: 165_000,
          type: "expense",
          category: "copias",
          createdAt: "x",
          updatedAt: "x",
        },
      ],
      200_000,
    );

    const res = await dispatchBudgetAlertViaServiceWorker(80, summary);
    expect(res).toEqual({ dispatched: true, via: "service-worker" });
    expect(postMessage).toHaveBeenCalledTimes(1);
    expect(postMessage.mock.calls[0]?.[0]).toMatchObject({
      type: "SHOW_BUDGET_ALERT",
      payload: {
        tag: "budget-threshold-alert",
      },
    });
  });
});
