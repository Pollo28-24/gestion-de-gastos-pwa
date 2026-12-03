"use client";

import { Search } from "lucide-react";
import { CATEGORIES, getCategoriesByType } from "@/lib/categories";
import { formatCurrency } from "@/lib/format";
import type {
  MovementFilterCategory,
  MovementFilterType,
  MovementSortOrder,
} from "@/lib/types";

interface MovementFiltersProps {
  filterType: MovementFilterType;
  onFilterTypeChange: (next: MovementFilterType) => void;
  filterCategory: MovementFilterCategory;
  onFilterCategoryChange: (next: MovementFilterCategory) => void;
  sortOrder: MovementSortOrder;
  onSortOrderChange: (next: MovementSortOrder) => void;
  searchQuery: string;
  onSearchQueryChange: (next: string) => void;
  counts: {
    all: number;
    income: number;
    expense: number;
  };
  totalCount: number;
  filteredCount: number;
  filteredNetCents: number;
  onResetFilters: () => void;
}

export function MovementFilters({
  filterType,
  onFilterTypeChange,
  filterCategory,
  onFilterCategoryChange,
  sortOrder,
  onSortOrderChange,
  searchQuery,
  onSearchQueryChange,
  counts,
  totalCount,
  filteredCount,
  filteredNetCents,
  onResetFilters,
}: MovementFiltersProps) {
  const tabs: { id: MovementFilterType; label: string; count: number }[] = [
    { id: "all", label: "Todos", count: counts.all },
    { id: "expense", label: "Gastos", count: counts.expense },
    { id: "income", label: "Ingresos", count: counts.income },
  ];

  const availableCategories =
    filterType === "all" ? CATEGORIES : getCategoriesByType(filterType);

  const hasActiveFilters =
    filterType !== "all" ||
    filterCategory !== "all" ||
    sortOrder !== "recent" ||
    searchQuery.trim().length > 0;

  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          role="tablist"
          aria-label="Filtrar movimientos por tipo"
          className="inline-flex w-full justify-between rounded-xl bg-panel p-1 md:w-auto md:justify-start"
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
                  "motion-press inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-lg px-2 py-2 text-[13px] font-semibold sm:gap-1.5 sm:px-3 md:flex-initial",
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

        <div className="relative w-full md:max-w-xs">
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
            className="min-h-11 w-full rounded-xl border border-line-strong bg-surface py-2 pl-9 pr-3.5 text-base text-text placeholder:text-muted sm:text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label htmlFor="movement-category-filter" className="block text-[13px] font-semibold text-muted">
            Categoría
          </label>
          <select
            id="movement-category-filter"
            value={filterCategory}
            onChange={(e) =>
              onFilterCategoryChange(e.target.value as MovementFilterCategory)
            }
            className="mt-1 min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-base text-text sm:text-sm"
          >
            <option value="all">Todas las categorías</option>
            {availableCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="movement-sort-order" className="block text-[13px] font-semibold text-muted">
            Ordenar por
          </label>
          <select
            id="movement-sort-order"
            value={sortOrder}
            onChange={(e) => onSortOrderChange(e.target.value as MovementSortOrder)}
            className="mt-1 min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 py-2 text-base text-text sm:text-sm"
          >
            <option value="recent">Más recientes primero</option>
            <option value="highest">Mayor monto primero</option>
            <option value="lowest">Menor monto primero</option>
          </select>
        </div>
      </div>

      {totalCount > 0 && hasActiveFilters ? (
        <div className="motion-panel-in flex flex-wrap items-center justify-between gap-2 rounded-xl bg-panel px-3.5 py-2 text-[13px]">
          <p className="text-muted tabular-nums">
            Mostrando{" "}
            <strong className="font-semibold text-text">
              {filteredCount} de {totalCount}
            </strong>{" "}
            · Neto filtrado:{" "}
            <strong
              className={
                filteredNetCents >= 0 ? "text-emerald-ink" : "text-danger-ink"
              }
            >
              {filteredNetCents >= 0 ? "+" : "−"}
              {formatCurrency(Math.abs(filteredNetCents))}
            </strong>
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="motion-press inline-flex min-h-11 items-center rounded-lg px-2.5 py-1 text-[13px] font-semibold text-emerald-ink hover:bg-emerald-soft"
          >
            Limpiar filtros
          </button>
        </div>
      ) : null}
    </div>
  );
}
