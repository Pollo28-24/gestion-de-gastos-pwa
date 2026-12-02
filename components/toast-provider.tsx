"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertTriangle, CheckCircle2, Trash2, X } from "lucide-react";

export type ToastTone = "success" | "warning" | "danger";
export type ToastIconKind = "check" | "alert" | "trash";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ShowToastInput {
  title: string;
  description?: string;
  tone?: ToastTone;
  icon?: ToastIconKind;
  action?: ToastAction;
  dedupeKey?: string;
  durationMs?: number;
}

interface ToastItem extends ShowToastInput {
  id: number;
  tone: ToastTone;
  durationMs: number;
  closing: boolean;
}

interface ToastContextValue {
  showToast: (input: ShowToastInput) => void;
  dismissToast: (id: number) => void;
}

const MAX_TOASTS = 3;
export const DEFAULT_TOAST_DURATION_MS = 3000;
const EXIT_ANIMATION_MS = 160;

const ToastContext = createContext<ToastContextValue | null>(null);

interface TimerRecord {
  dismissTimeout?: ReturnType<typeof setTimeout>;
  removeTimeout?: ReturnType<typeof setTimeout>;
  startedAt: number;
  remainingMs: number;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastsRef = useRef<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef(new Map<number, TimerRecord>());

  const commitToasts = useCallback((nextList: ToastItem[]) => {
    toastsRef.current = nextList;
    setToasts(nextList);
  }, []);

  const clearTimers = useCallback((id: number) => {
    const record = timersRef.current.get(id);
    if (!record) return;
    if (record.dismissTimeout) clearTimeout(record.dismissTimeout);
    if (record.removeTimeout) clearTimeout(record.removeTimeout);
    timersRef.current.delete(id);
  }, []);

  const dismissToast = useCallback(
    (id: number) => {
      const target = toastsRef.current.find((item) => item.id === id);
      if (!target) return;

      const existing = timersRef.current.get(id);
      if (existing?.dismissTimeout) clearTimeout(existing.dismissTimeout);
      if (existing?.removeTimeout) return;

      commitToasts(
        toastsRef.current.map((item) =>
          item.id === id ? { ...item, closing: true } : item,
        ),
      );

      const removeTimeout = setTimeout(() => {
        timersRef.current.delete(id);
        commitToasts(toastsRef.current.filter((item) => item.id !== id));
      }, EXIT_ANIMATION_MS);

      timersRef.current.set(id, {
        startedAt: Date.now(),
        remainingMs: 0,
        removeTimeout,
      });
    },
    [commitToasts],
  );

  const scheduleAutoDismiss = useCallback(
    (id: number, delayMs: number) => {
      clearTimers(id);
      const dismissTimeout = setTimeout(() => {
        dismissToast(id);
      }, delayMs);

      timersRef.current.set(id, {
        dismissTimeout,
        startedAt: Date.now(),
        remainingMs: delayMs,
      });
    },
    [clearTimers, dismissToast],
  );

  const pauseToast = useCallback((id: number) => {
    const record = timersRef.current.get(id);
    if (!record?.dismissTimeout) return;

    clearTimeout(record.dismissTimeout);
    const elapsed = Date.now() - record.startedAt;
    const remainingMs = Math.max(600, record.remainingMs - elapsed);
    timersRef.current.set(id, {
      startedAt: Date.now(),
      remainingMs,
    });
  }, []);

  const resumeToast = useCallback(
    (id: number) => {
      const record = timersRef.current.get(id);
      if (!record || record.dismissTimeout || record.removeTimeout) return;
      scheduleAutoDismiss(id, record.remainingMs);
    },
    [scheduleAutoDismiss],
  );

  const showToast = useCallback(
    (input: ShowToastInput) => {
      const id = nextIdRef.current++;
      const durationMs = input.durationMs ?? DEFAULT_TOAST_DURATION_MS;
      const nextToast: ToastItem = {
        ...input,
        id,
        tone: input.tone ?? "success",
        durationMs,
        closing: false,
      };

      const filtered = input.dedupeKey
        ? toastsRef.current.filter((item) => {
            if (item.dedupeKey === input.dedupeKey) {
              clearTimers(item.id);
              return false;
            }
            return true;
          })
        : [...toastsRef.current];

      const nextList = [...filtered, nextToast];
      while (nextList.length > MAX_TOASTS) {
        const evicted = nextList.shift();
        if (evicted) clearTimers(evicted.id);
      }

      commitToasts(nextList);
      scheduleAutoDismiss(id, durationMs);
    },
    [clearTimers, commitToasts, scheduleAutoDismiss],
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      for (const record of activeTimers.values()) {
        if (record.dismissTimeout) clearTimeout(record.dismissTimeout);
        if (record.removeTimeout) clearTimeout(record.removeTimeout);
      }
      activeTimers.clear();
    };
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-stretch gap-2.5 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
      >
        {toasts.map((toast) => (
          <ToastCard
            key={toast.id}
            toast={toast}
            onDismiss={dismissToast}
            onPause={pauseToast}
            onResume={resumeToast}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast debe usarse dentro de <ToastProvider>");
  }
  return context;
}

const TONE_STYLES: Record<
  ToastTone,
  {
    container: string;
    badge: string;
    title: string;
    action: string;
  }
> = {
  success: {
    container: "border-emerald/35 bg-surface",
    badge: "bg-emerald-soft text-emerald-ink",
    title: "text-text",
    action: "border-emerald/30 bg-emerald-soft text-emerald-ink hover:bg-emerald/15",
  },
  warning: {
    container: "border-amber/40 bg-surface",
    badge: "bg-amber-soft text-amber-ink",
    title: "text-text",
    action: "border-amber/30 bg-amber-soft text-amber-ink hover:bg-amber/15",
  },
  danger: {
    container: "border-danger/40 bg-surface",
    badge: "bg-danger-soft text-danger-ink",
    title: "text-text",
    action: "border-danger/30 bg-danger-soft text-danger-ink hover:bg-danger/15",
  },
};

function ToastCard({
  toast,
  onDismiss,
  onPause,
  onResume,
}: {
  toast: ToastItem;
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number) => void;
}) {
  const styles = TONE_STYLES[toast.tone];

  return (
    <div
      role="status"
      data-toast-tone={toast.tone}
      onMouseEnter={() => onPause(toast.id)}
      onMouseLeave={() => onResume(toast.id)}
      onFocusCapture={() => onPause(toast.id)}
      onBlurCapture={() => onResume(toast.id)}
      className={[
        "pointer-events-auto flex items-center gap-3 rounded-2xl border p-3.5 text-text shadow-[0_12px_28px_-12px_rgba(15,23,42,0.22)]",
        styles.container,
        toast.closing ? "motion-toast-out" : "motion-toast-in",
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={[
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          styles.badge,
        ].join(" ")}
      >
        <ToneIcon tone={toast.tone} icon={toast.icon} />
      </span>

      <div className="min-w-0 flex-1">
        <p className={`text-sm font-semibold leading-snug ${styles.title}`}>
          {toast.title}
        </p>
        {toast.description ? (
          <p className="mt-0.5 truncate text-[13px] text-muted">{toast.description}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {toast.action ? (
          <button
            type="button"
            onClick={() => {
              onDismiss(toast.id);
              toast.action?.onClick();
            }}
            className={[
              "inline-flex min-h-11 items-center rounded-xl border px-3 py-2 text-[13px] font-semibold transition-colors duration-150 active:scale-[0.98]",
              styles.action,
            ].join(" ")}
          >
            {toast.action.label}
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => onDismiss(toast.id)}
          aria-label="Cerrar notificación"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-muted transition-colors duration-150 hover:bg-panel hover:text-text active:scale-[0.96]"
        >
          <X className="size-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function ToneIcon({ tone, icon }: { tone: ToastTone; icon?: ToastIconKind }) {
  const kind =
    icon ?? (tone === "success" ? "check" : tone === "warning" ? "alert" : "alert");

  if (kind === "check") {
    return <CheckCircle2 className="size-5" strokeWidth={2} />;
  }
  if (kind === "trash") {
    return <Trash2 className="size-5" strokeWidth={2} />;
  }
  return <AlertTriangle className="size-5" strokeWidth={2} />;
}
