import Link from "next/link";

export default function NotFoundPage() {
  return (
    <main
      id="contenido-principal"
      className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-12 sm:px-6"
    >
      <section className="w-full rounded-2xl border border-line bg-surface p-8 text-center">
        <h1 className="text-xl font-bold text-text">Página no encontrada</h1>
        <p className="mt-2 text-sm text-muted">
          La ruta solicitada no existe en Gestión de Gastos.
        </p>
        <div className="mt-6 flex justify-center">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-btn-emerald px-5 py-2.5 text-sm font-semibold text-btn-emerald-fg transition-colors duration-150 hover:bg-btn-emerald-hover"
          >
            Volver al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}
