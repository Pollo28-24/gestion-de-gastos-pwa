"use client";

import { formatCurrency, formatPercentage } from "@/lib/format";
import type { CategoryBreakdownItem, MovementFilterCategory } from "@/lib/types";

interface CategoryBreakdownProps {
  items: readonly CategoryBreakdownItem[];
  activeCategory: MovementFilterCategory;
  onSelectCategory: (category: MovementFilterCategory) => void;
}

export function CategoryBreakdown({
  items,
  activeCategory,
  onSelectCategory,
}: CategoryBreakdownProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Distribución de gastos por categoría"
      className="motion-panel-in rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-text">Gastos por categoría</h2>
        <span className="text-[13px] text-muted">Toca una categoría para filtrar</span>
      </div>

      <ul className="mt-4 space-y-2.5">
        {items.map((item) => {
          const isSelected = activeCategory === item.categoryId;
          const barScale = Math.min(1, Math.max(0.03, item.percentageOfExpenses / 100));

          return (
            <li key={item.categoryId}>
              <button
                type="button"
                onClick={() =>
                  onSelectCategory(isSelected ? "all" : item.categoryId)
                }
                aria-pressed={isSelected}
                className={[
                  "motion-press block w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150",
                  isSelected
                    ? "border-amber bg-amber-soft/50"
                    : "border-transparent bg-panel/60 hover:border-line-strong hover:bg-panel",
                ].join(" ")}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-semibold text-text">
                    {item.label}{" "}
                    <span className="font-normal text-muted tabular-nums">
                      ({item.count})
                    </span>
                  </span>
                  <span className="font-bold text-text tabular-nums">
                    {formatCurrency(item.totalCents)}{" "}
                    <span className="font-semibold text-muted">
                      · {formatPercentage(item.percentageOfExpenses)}
                    </span>
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface"
                >
                  <div
                    className="motion-bar h-full w-full rounded-full bg-amber"
                    style={{ transform: `scaleX(${barScale})` }}
                  />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
