"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, X } from "lucide-react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function subscribeDisplayMode(callback: () => void): () => void {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    mq.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function getStandaloneSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function subscribeClientMount(): () => void {
  return () => {};
}

interface InstallPromptProps {
  fullWidth?: boolean;
}

export function InstallPrompt({ fullWidth = false }: InstallPromptProps = {}) {
  const [promptEvent, setPromptEvent] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showManualGuide, setShowManualGuide] = useState(false);

  const isClient = useSyncExternalStore(
    subscribeClientMount,
    () => true,
    () => false,
  );

  const isStandalone = useSyncExternalStore(
    subscribeDisplayMode,
    getStandaloneSnapshot,
    () => false,
  );

  const isIosSafari =
    isClient &&
    /iphone|ipad|ipod/i.test(window.navigator.userAgent) &&
    !/crios|fxios|edgios/i.test(window.navigator.userAgent);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };

    const onInstalled = () => {
      setPromptEvent(null);
      setShowManualGuide(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!showManualGuide) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setShowManualGuide(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showManualGuide]);

  if (!isClient || isStandalone) return null;

  const hasNativePrompt = Boolean(promptEvent);

  const handleInstallClick = async () => {
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") {
          setPromptEvent(null);
          setShowManualGuide(false);
          return;
        }
        // El evento beforeinstallprompt en Chromium solo puede invocarse una vez;
        // si se descarta, pasamos al modo guía discreta hasta que el navegador emita otro.
        setPromptEvent(null);
        setShowManualGuide(true);
      } catch {
        setPromptEvent(null);
        setShowManualGuide(true);
      }
      return;
    }

    setShowManualGuide((prev) => !prev);
  };

  return (
    <div className={fullWidth ? "relative w-full" : "relative flex items-center"}>
      <button
        type="button"
        onClick={handleInstallClick}
        data-testid="install-prompt-button"
        aria-label="Instalar aplicación"
        aria-expanded={hasNativePrompt ? undefined : showManualGuide}
        className={[
          "motion-press inline-flex min-h-11 min-w-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-[13px] font-semibold",
          fullWidth ? "w-full justify-start" : "justify-center",
          hasNativePrompt
            ? "border-btn-emerald bg-btn-emerald text-btn-emerald-fg hover:bg-btn-emerald-hover"
            : "border-line-strong bg-surface text-muted hover:bg-panel hover:text-text",
        ].join(" ")}
      >
        <Download className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="hidden sm:inline">
          {hasNativePrompt ? "Instalar app" : "Cómo instalar"}
        </span>
      </button>

      {showManualGuide ? (
        <div
          role="dialog"
          aria-label="Instrucciones para instalar Gestión de Gastos"
          className="motion-curtain-in fixed right-4 top-20 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-emerald/35 bg-panel p-4 text-sm text-text"
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-sm font-bold text-text">
              {isIosSafari ? "Instalar en iPhone o iPad" : "Instalar Gestión de Gastos"}
            </h3>
            <button
              type="button"
              onClick={() => setShowManualGuide(false)}
              aria-label="Cerrar instrucciones de instalación"
              className="inline-flex size-11 -mr-2 -mt-2 items-center justify-center rounded-xl text-muted hover:bg-panel hover:text-text"
            >
              <X className="size-4" strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          {isIosSafari ? (
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Toca el botón <strong className="text-text">Compartir</strong> en Safari y
              elige <strong className="text-text">«Agregar a inicio»</strong> para usarla
              en pantalla completa y sin conexión.
            </p>
          ) : (
            <div className="mt-1.5 space-y-2 text-[13px] leading-relaxed text-muted">
              <p>
                Tu navegador no mostró el diálogo automático en este momento. Puedes
                instalarla manualmente:
              </p>
              <ul className="list-disc space-y-1 pl-4">
                <li>
                  <strong className="text-text">Chrome / Edge:</strong> abre el menú del
                  navegador o el ícono de instalación en la barra de direcciones y elige{" "}
                  <strong className="text-text">«Instalar aplicación»</strong>.
                </li>
                <li>
                  <strong className="text-text">Safari iOS:</strong> toca{" "}
                  <strong className="text-text">Compartir → «Agregar a inicio»</strong>.
                </li>
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowManualGuide(false)}
            className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-emerald-soft px-3.5 py-2 text-[13px] font-semibold text-emerald-ink hover:bg-emerald/15"
          >
            Entendido
          </button>
        </div>
      ) : null}
    </div>
  );
}
