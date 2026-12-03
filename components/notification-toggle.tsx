"use client";

import { useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import {
  getNotificationPermissionStatus,
  type NotificationPermissionValue,
} from "@/lib/notifications";

interface NotificationToggleProps {
  alertsEnabled: boolean;
  onActivateClick: () => void;
  fullWidth?: boolean;
}

const permissionListeners = new Set<() => void>();

export function notifyPermissionStatusChange(): void {
  for (const listener of permissionListeners) {
    listener();
  }
}

function subscribePermission(callback: () => void): () => void {
  permissionListeners.add(callback);

  if (typeof window === "undefined") {
    return () => {
      permissionListeners.delete(callback);
    };
  }

  const onFocus = () => callback();
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onFocus);

  return () => {
    permissionListeners.delete(callback);
    window.removeEventListener("focus", onFocus);
    document.removeEventListener("visibilitychange", onFocus);
  };
}

function subscribeClientMount(): () => void {
  return () => {};
}

export function useNotificationPermission(): {
  isClient: boolean;
  permission: NotificationPermissionValue;
} {
  const isClient = useSyncExternalStore(
    subscribeClientMount,
    () => true,
    () => false,
  );

  const permission: NotificationPermissionValue = useSyncExternalStore(
    subscribePermission,
    getNotificationPermissionStatus,
    () => "default",
  );

  return { isClient, permission };
}

export function NotificationToggle({
  alertsEnabled,
  onActivateClick,
  fullWidth = false,
}: NotificationToggleProps) {
  const { isClient, permission } = useNotificationPermission();

  if (!isClient) {
    return (
      <button
        type="button"
        disabled
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 py-2 text-[13px] font-semibold text-muted"
      >
        <Bell className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">Alertas</span>
      </button>
    );
  }

  const isActive = permission === "granted" && alertsEnabled;
  const isDenied = permission === "denied";
  const isUnsupported = permission === "unsupported";

  const label = isActive
    ? "Alertas activas"
    : isDenied
      ? "Alertas bloqueadas"
      : isUnsupported
        ? "Alertas no disponibles"
        : "Activar alertas";

  const styleClass = isActive
    ? "border-emerald/35 bg-emerald-soft text-emerald-ink hover:bg-emerald/15"
    : isDenied
      ? "border-danger/35 bg-danger-soft text-danger-ink hover:bg-danger/15"
      : "border-line-strong bg-surface text-text hover:bg-panel";

  return (
    <button
      type="button"
      onClick={onActivateClick}
      data-testid="notification-toggle"
      aria-pressed={isActive}
      aria-label={label}
      className={[
        "motion-press inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-semibold",
        fullWidth ? "w-full justify-start" : "justify-center",
        styleClass,
      ].join(" ")}
    >
      {isActive ? (
        <BellRing className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      ) : isDenied || isUnsupported ? (
        <BellOff className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      ) : (
        <Bell className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}
