import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { PwaRegister } from "@/components/pwa-register";
import { ToastProvider } from "@/components/toast-provider";
import "./globals.css";

const plusJakarta = localFont({
  src: [
    {
      path: "./fonts/plus-jakarta-sans-latin.woff2",
      weight: "200 800",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-jakarta",
});

const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

const devSwCleanupScript = `
(function () {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.getRegistrations().then(function (regs) {
    if (!regs || regs.length === 0) return;
    return Promise.all(regs.map(function (reg) { return reg.unregister(); })).then(function () {
      if ("caches" in window) {
        return caches.keys().then(function (keys) {
          return Promise.all(
            keys.filter(function (k) { return k.indexOf("gastos-") === 0; })
                .map(function (k) { return caches.delete(k); })
          );
        });
      }
    }).then(function () {
      try {
        if (!window.sessionStorage.getItem("gastos:sw-dev-cleaned")) {
          window.sessionStorage.setItem("gastos:sw-dev-cleaned", "1");
          window.location.reload();
        }
      } catch (_) {}
    });
  }).catch(function () {});
})();
`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Gestión de Gastos",
    template: "%s · Gestión de Gastos",
  },
  description:
    "Cartera digital personal offline-first para administrar ingresos, gastos diarios y alertas de presupuesto.",
  applicationName: "Gestión de Gastos",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-72x72.png", sizes: "72x72", type: "image/png" },
      { url: "/icons/icon-96x96.png", sizes: "96x96", type: "image/png" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    shortcut: "/icons/icon-96x96.png",
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#090F1A" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX" className={plusJakarta.variable}>
      <body className="flex min-h-dvh flex-col bg-canvas text-text">
        <a
          href="#contenido-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-emerald focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-md"
        >
          Saltar al contenido
        </a>
        <ToastProvider>
          <div className="flex flex-1 flex-col">{children}</div>
          <PwaRegister />
        </ToastProvider>
        {process.env.NODE_ENV === "development" ? (
          <Script id="sw-dev-cleanup" strategy="beforeInteractive">
            {devSwCleanupScript}
          </Script>
        ) : null}
      </body>
    </html>
  );
}
