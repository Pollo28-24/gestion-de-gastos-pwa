import { formatCurrency, formatPercentage } from "@/lib/format";
import type { FinanceSummary, NotificationThreshold } from "@/lib/types";

export type NotificationPermissionValue =
  | NotificationPermission
  | "unsupported";

export interface BudgetNotificationPayload {
  title: string;
  body: string;
  tag: string;
}

export interface DispatchNotificationResult {
  dispatched: boolean;
  via: "service-worker" | "none";
  reason?: string;
}

export function isNotificationSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator
  );
}

export function getNotificationPermissionStatus(): NotificationPermissionValue {
  if (!isNotificationSupported()) return "unsupported";
  return window.Notification.permission;
}

export function buildBudgetNotificationPayload(
  threshold: NotificationThreshold,
  summary: FinanceSummary,
): BudgetNotificationPayload {
  const pct = formatPercentage(summary.consumedPercentage);
  const spent = formatCurrency(summary.totalExpenseCents);
  const limit = formatCurrency(summary.budgetLimitCents);

  if (threshold === 100) {
    return {
      title: "Presupuesto superado · Gestión de Gastos",
      body: `Consumiste el ${pct} de tu presupuesto (${spent} de ${limit}).`,
      tag: "budget-threshold-alert",
    };
  }

  return {
    title: "Alerta de presupuesto · Gestión de Gastos",
    body: `Llevas el ${pct} de tu presupuesto límite (${spent} de ${limit}).`,
    tag: "budget-threshold-alert",
  };
}

export async function requestBudgetPermission(): Promise<NotificationPermissionValue> {
  if (!isNotificationSupported()) return "unsupported";

  try {
    const result = await window.Notification.requestPermission();
    return result;
  } catch {
    return getNotificationPermissionStatus();
  }
}

async function resolveActiveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  try {
    const existing = await navigator.serviceWorker.getRegistration("/");
    if (!existing) return null;
    if (existing.active) return existing;

    const readyOrTimeout = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    return readyOrTimeout;
  } catch {
    return null;
  }
}

async function sendPayloadToServiceWorker(
  payload: BudgetNotificationPayload,
): Promise<DispatchNotificationResult> {
  if (!isNotificationSupported()) {
    return { dispatched: false, via: "none", reason: "unsupported" };
  }

  if (window.Notification.permission !== "granted") {
    return { dispatched: false, via: "none", reason: "permission_not_granted" };
  }

  const registration = await resolveActiveServiceWorkerRegistration();

  if (registration?.active) {
    registration.active.postMessage({
      type: "SHOW_BUDGET_ALERT",
      payload,
    });
    return { dispatched: true, via: "service-worker" };
  }

  if (registration && typeof registration.showNotification === "function") {
    await registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192x192.png",
      badge: "/icons/icon-96x96.png",
      tag: payload.tag,
    });
    return { dispatched: true, via: "service-worker" };
  }

  return { dispatched: false, via: "none", reason: "service_worker_not_ready" };
}

export async function dispatchBudgetAlertViaServiceWorker(
  threshold: NotificationThreshold,
  summary: FinanceSummary,
): Promise<DispatchNotificationResult> {
  return sendPayloadToServiceWorker(
    buildBudgetNotificationPayload(threshold, summary),
  );
}

export async function dispatchTestAlertViaServiceWorker(
  summary: FinanceSummary,
): Promise<DispatchNotificationResult> {
  const pct = formatPercentage(summary.consumedPercentage);
  return sendPayloadToServiceWorker({
    title: "Prueba de alerta · Gestión de Gastos",
    body: `Service Worker activo. Consumo actual: ${pct} (${formatCurrency(summary.totalExpenseCents)} de ${formatCurrency(summary.budgetLimitCents)}).`,
    tag: "budget-test-alert",
  });
}
