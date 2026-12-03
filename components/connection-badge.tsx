"use client";

import { useSyncExternalStore } from "react";
import { Wifi, WifiOff } from "lucide-react";

function subscribeOnline(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getOnlineSnapshot(): boolean {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

interface ConnectionBadgeProps {
  fullWidth?: boolean;
}

export function ConnectionBadge({ fullWidth = false }: ConnectionBadgeProps = {}) {
  const isOnline = useSyncExternalStore(
    subscribeOnline,
    getOnlineSnapshot,
    () => true,
  );

  return (
    <span
      role="status"
      aria-live="polite"
      data-testid="connection-status"
      data-online={isOnline ? "true" : "false"}
      className={[
        "inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-2.5 py-2 text-[13px] font-semibold transition-colors duration-150 sm:px-3",
        fullWidth ? "w-full justify-start" : "",
        isOnline
          ? "border-emerald/25 bg-emerald-soft text-emerald-ink"
          : "border-amber/40 bg-amber-soft text-amber-ink",
      ].join(" ")}
    >
      {isOnline ? (
        <>
          <Wifi className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>En línea</span>
        </>
      ) : (
        <>
          <WifiOff className="size-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
          <span>Modo Offline</span>
        </>
      )}
    </span>
  );
}
