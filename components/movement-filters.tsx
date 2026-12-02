"use client";

import { Search } from "lucide-react";
import type { MovementFilterType } from "@/lib/types";

interface MovementFiltersProps {
  filterType: MovementFilterType;
  onFilterTypeChange: (next: MovementFilterType) => void;
  searchQuery: string;
  onSearchQueryChange: (next: string) => void;
  counts: {
    all: number;
    income: number;
    expense: number;
  };
}

export function MovementFilters({
  filterType,
  onFilterTypeChange,
  searchQuery,
  onSearchQueryChange,
  counts,
}: MovementFiltersProps) {
  const tabs: { id: MovementFilterType; label: string; count: number }[] = [
    { id: "all", label: "Todos", count: counts.all },
    { id: "expense", label: "Gastos", count: counts.expense },
    { id: "income", label: "Ingresos", count: counts.income },
  ];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="tablist"
        aria-label="Filtrar movimientos por tipo"
        className="inline-flex rounded-xl bg-panel p-1"
      >
        {tabs.map((tab) => {
          const active = filterType === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onFilterTypeChange(tab.id)}
              className={[
                "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-semibold transition-colors duration-150",
                active
                  ? "bg-surface text-text shadow-xs"
                  : "text-muted hover:text-text",
              ].join(" ")}
            >
              <span>{tab.label}</span>
              <span className="rounded-full bg-panel px-1.5 py-0.5 text-[13px] font-bold text-muted tabular-nums">
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative flex-1 sm:max-w-xs">
        <label htmlFor="movement-search" className="sr-only">
          Buscar movimientos
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
          strokeWidth={2}
          aria-hidden="true"
        />
        <input
          id="movement-search"
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Buscar concepto o categoría…"
          className="min-h-11 w-full rounded-xl border border-line-strong bg-surface py-2 pl-9 pr-3.5 text-base text-text placeholder:text-muted/70 sm:text-sm"
        />
      </div>
    </div>
  );
}
