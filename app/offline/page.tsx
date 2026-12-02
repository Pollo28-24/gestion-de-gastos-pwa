import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sin conexión",
  description: "Abre tu cartera personal guardada en este dispositivo.",
};

export default function OfflinePage() {
  return (
    <main
      id="contenido-principal"
      className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12 sm:px-6"
    >
      <section className="w-full rounded-2xl border border-line bg-surface p-8 text-center">
        <div className="relative mx-auto mb-5 size-16 overflow-hidden rounded-2xl border border-line bg-panel">
          <Image
            src="/icons/icon-128x128.png"
            alt=""
            fill
            sizes="64px"
            unoptimized
            className="object-contain"
          />
        </div>
        <h1 className="text-xl font-bold text-text">Modo sin conexión</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          No se pudo abrir esta ruta nueva sin internet, pero tu cartera principal y tus
          movimientos locales siguen disponibles offline.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-btn-emerald px-5 py-2.5 text-sm font-semibold text-btn-emerald-fg transition-colors duration-150 hover:bg-btn-emerald-hover"
          >
            Ir a mi cartera
          </Link>
        </div>
      </section>
    </main>
  );
}
