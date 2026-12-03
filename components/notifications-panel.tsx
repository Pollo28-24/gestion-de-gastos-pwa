"use client";

import { Bell, BellOff, BellRing, Send } from "lucide-react";
import type { NotificationThreshold } from "@/lib/types";
import type { NotificationPermissionValue } from "@/lib/notifications";

interface NotificationsPanelProps {
  permission: NotificationPermissionValue;
  alertsEnabled: boolean;
  lastNotifiedThreshold: NotificationThreshold | null;
  onToggleAlerts: () => void;
  onSendTestAlert: () => void;
}

export function NotificationsPanel({
  permission,
  alertsEnabled,
  lastNotifiedThreshold,
  onToggleAlerts,
  onSendTestAlert,
}: NotificationsPanelProps) {
  const isActive = permission === "granted" && alertsEnabled;
  const isDenied = permission === "denied";
  const isUnsupported = permission === "unsupported";

  const statusText = isActive
    ? "Activas (disparo automático en 80% y 100%)"
    : isDenied
      ? "Bloqueadas en el navegador (la app funciona normal sin bloqueos)"
      : isUnsupported
        ? "Notification API no disponible en esta vista"
        : permission === "granted"
          ? "Permiso concedido, alertas pausadas"
          : "Pendiente de autorización";

  return (
    <section
      aria-label="Configuración de alertas del Service Worker"
      className="rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-text">Alertas nativas del sistema</h2>
          <p className="mt-0.5 text-[13px] text-muted">
            El Service Worker emite avisos nativos sin duplicados cuando tus gastos cruzan 80% y 100%.
          </p>
        </div>

        <span
          aria-hidden="true"
          className={[
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            isActive
              ? "bg-emerald-soft text-emerald-ink"
              : isDenied || isUnsupported
                ? "bg-danger-soft text-danger-ink"
                : "bg-panel text-muted",
          ].join(" ")}
        >
          {isActive ? (
            <BellRing className="size-5" strokeWidth={2} />
          ) : isDenied || isUnsupported ? (
            <BellOff className="size-5" strokeWidth={2} />
          ) : (
            <Bell className="size-5" strokeWidth={2} />
          )}
        </span>
      </div>

      <dl className="mt-4 space-y-2 rounded-xl bg-panel p-3.5 text-[13px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="font-semibold text-muted">Estado actual</dt>
          <dd className="font-semibold text-text">{statusText}</dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="font-semibold text-muted">Último umbral notificado</dt>
          <dd className="font-semibold text-text tabular-nums">
            {lastNotifiedThreshold ? `${lastNotifiedThreshold}%` : "Ninguno en este ciclo"}
          </dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onToggleAlerts}
          className={[
            "motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold",
            isActive
              ? "border border-line-strong bg-surface text-text hover:bg-panel"
              : "bg-btn-emerald text-btn-emerald-fg hover:bg-btn-emerald-hover",
          ].join(" ")}
        >
          <Bell className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>{isActive ? "Pausar alertas" : "Activar alertas"}</span>
        </button>

        {isActive ? (
          <button
            type="button"
            onClick={onSendTestAlert}
            data-testid="test-sw-alert-button"
            className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-4 py-2 text-[13px] font-semibold text-text hover:bg-panel"
          >
            <Send className="size-4 shrink-0 text-emerald-ink" strokeWidth={2} aria-hidden="true" />
            <span>Probar notificación SW</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
