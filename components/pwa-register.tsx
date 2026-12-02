"use client";

import { useEffect } from "react";

function collectStaticAssetPaths(): string[] {
  const paths = new Set<string>();

  if (typeof document !== "undefined") {
    document
      .querySelectorAll<HTMLScriptElement>("script[src]")
      .forEach((el) => {
        try {
          const url = new URL(el.src, window.location.origin);
          if (url.origin === window.location.origin && url.pathname.startsWith("/_next/static/")) {
            paths.add(url.pathname + url.search);
          }
        } catch {
          // Ignore malformed script src
        }
      });

    document
      .querySelectorAll<HTMLLinkElement>("link[href]")
      .forEach((el) => {
        try {
          const url = new URL(el.href, window.location.origin);
          if (url.origin === window.location.origin && url.pathname.startsWith("/_next/static/")) {
            paths.add(url.pathname + url.search);
          }
        } catch {
          // Ignore malformed link href
        }
      });
  }

  if (typeof performance !== "undefined" && typeof performance.getEntriesByType === "function") {
    for (const entry of performance.getEntriesByType("resource")) {
      try {
        const url = new URL(entry.name, window.location.origin);
        if (url.origin === window.location.origin && url.pathname.startsWith("/_next/static/")) {
          paths.add(url.pathname + url.search);
        }
      } catch {
        // Ignore malformed entry name
      }
    }
  }

  return Array.from(paths);
}

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then(async (registrations) => {
          if (registrations.length === 0) return;
          await Promise.all(registrations.map((reg) => reg.unregister()));
          if ("caches" in window) {
            const keys = await caches.keys();
            await Promise.all(
              keys
                .filter((key) => key.startsWith("gastos-"))
                .map((key) => caches.delete(key)),
            );
          }
          if (!window.sessionStorage.getItem("gastos:sw-dev-cleaned")) {
            window.sessionStorage.setItem("gastos:sw-dev-cleaned", "1");
            window.location.reload();
          }
        })
        .catch(() => {});
      return;
    }

    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;

    const onControllerChange = () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    const warmAssets = (reg: ServiceWorkerRegistration) => {
      const target = reg.active ?? navigator.serviceWorker.controller;
      if (!target) return;
      const urls = collectStaticAssetPaths();
      if (urls.length > 0) {
        target.postMessage({ type: "CACHE_ASSETS", urls });
      }
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((registration) => {
          registration.update().catch(() => {});
          return navigator.serviceWorker.ready;
        })
        .then((readyReg) => {
          warmAssets(readyReg);
        })
        .catch(() => {});
    };

    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register);
    }

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      window.removeEventListener("load", register);
    };
  }, []);

  return null;
}
