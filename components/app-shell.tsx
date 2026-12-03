"use client";

import type { ReactNode } from "react";
import {
  LayoutDashboard,
  ListOrdered,
  PlusCircle,
  SlidersHorizontal,
} from "lucide-react";
import { Header } from "@/components/header";
import { formatCurrency, formatPercentage } from "@/lib/format";
import type { AppSection, FinanceSummary } from "@/lib/types";

interface NavItem {
  id: AppSection;
  label: string;
  mobileLabel: string;
  ariaLabel: string;
  description: string;
}

const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "resumen",
    label: "Resumen",
    mobileLabel: "Inicio",
    ariaLabel: "Resumen financiero",
    description: "Panorama general y saldo",
  },
  {
    id: "registrar",
    label: "Registrar",
    mobileLabel: "Nuevo",
    ariaLabel: "Registrar movimiento",
    description: "Nuevo gasto o ingreso",
  },
  {
    id: "movimientos",
    label: "Movimientos",
    mobileLabel: "Lista",
    ariaLabel: "Historial de movimientos",
    description: "Filtros y edición",
  },
  {
    id: "presupuesto",
    label: "Presupuesto y Datos",
    mobileLabel: "Ajustes",
    ariaLabel: "Presupuesto, alertas y respaldo",
    description: "Límite, SW y exportación",
  },
];

function SectionIcon({ id }: { id: AppSection }) {
  if (id === "resumen") {
    return <LayoutDashboard className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />;
  }
  if (id === "registrar") {
    return <PlusCircle className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />;
  }
  if (id === "movimientos") {
    return <ListOrdered className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />;
  }
  return <SlidersHorizontal className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />;
}

interface AppShellProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  movementCount: number;
  isEditingMovement: boolean;
  summary: FinanceSummary;
  headerActions: ReactNode;
  children: ReactNode;
}

export function AppShell({
  activeSection,
  onSelectSection,
  movementCount,
  isEditingMovement,
  summary,
  headerActions,
  children,
}: AppShellProps) {
  const sidebarAccent =
    summary.alertLevel === "exceeded"
      ? "text-danger-ink"
      : summary.alertLevel === "warning"
        ? "text-amber-ink"
        : "text-emerald-ink";

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <Header wide actions={headerActions} />

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-8 px-4 sm:px-6 lg:px-8">
        {/* Rail lateral en escritorio */}
        <aside
          aria-label="Secciones principales"
          className="hidden lg:block lg:w-64 lg:shrink-0 lg:py-8"
        >
          <div className="sticky top-24 space-y-5">
            <nav
              aria-label="Menú de secciones"
              className="space-y-1.5 rounded-2xl border border-line bg-surface p-3"
            >
              {NAV_ITEMS.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    data-testid={`nav-desktop-${item.id}`}
                    aria-current={active ? "page" : undefined}
                    className={[
                      "motion-press flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left",
                      active
                        ? "bg-emerald-soft text-emerald-ink"
                        : "text-muted hover:bg-panel hover:text-text",
                    ].join(" ")}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <SectionIcon id={item.id} />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold">
                          {item.id === "registrar" && isEditingMovement
                            ? "Editando movimiento"
                            : item.label}
                        </span>
                        <span className="block truncate text-[13px] opacity-80">
                          {item.description}
                        </span>
                      </span>
                    </span>

                    {item.id === "movimientos" ? (
                      <span className="shrink-0 rounded-full bg-panel px-2 py-0.5 text-[13px] font-bold text-text tabular-nums">
                        {movementCount}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </nav>

            <div className="rounded-2xl border border-line bg-panel/70 p-4 text-[13px]">
              <p className="font-semibold text-muted">Estado rápido</p>
              <p className="mt-1 text-lg font-bold text-text tabular-nums">
                {formatCurrency(summary.availableBalanceCents)}
              </p>
              <p className={`mt-0.5 font-semibold tabular-nums ${sidebarAccent}`}>
                {formatPercentage(summary.consumedPercentage)} del presupuesto usado
              </p>
            </div>
          </div>
        </aside>

        {/* Área de interfaz activa */}
        <main
          id="contenido-principal"
          className="min-w-0 flex-1 py-5 pb-24 lg:py-8 lg:pb-12"
        >
          {children}
        </main>
      </div>

      {/* Barra inferior fija en móvil/tablet */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-2 py-1.5 backdrop-blur-xs lg:hidden pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                data-testid={`nav-mobile-${item.id}`}
                aria-label={item.ariaLabel}
                aria-current={active ? "page" : undefined}
                className={[
                  "motion-press flex min-h-12 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-[13px] font-semibold",
                  active
                    ? "bg-emerald-soft text-emerald-ink"
                    : "text-muted hover:bg-panel hover:text-text",
                ].join(" ")}
              >
                <SectionIcon id={item.id} />
                <span className="leading-none">
                  {item.id === "registrar" && isEditingMovement
                    ? "Editar"
                    : item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
