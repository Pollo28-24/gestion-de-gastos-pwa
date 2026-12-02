import type { CategoryId, CategoryOption, MovementType } from "@/lib/types";

export const CATEGORIES: readonly CategoryOption[] = [
  // Gastos diarios
  {
    id: "alimentos",
    label: "Alimentos",
    type: "expense",
    description: "Comidas, desayunos, café y despensa",
  },
  {
    id: "transporte",
    label: "Transporte",
    type: "expense",
    description: "Camión, metro, gasolina o pasajes",
  },
  {
    id: "copias",
    label: "Copias e impresiones",
    type: "expense",
    description: "Copias, engargolados y papelería rápida",
  },
  {
    id: "materiales",
    label: "Materiales escolares",
    type: "expense",
    description: "Libretas, útiles, libros o material de práctica",
  },
  {
    id: "servicios",
    label: "Servicios",
    type: "expense",
    description: "Recargas, internet, suscripciones o luz",
  },
  {
    id: "salud",
    label: "Salud",
    type: "expense",
    description: "Farmacia, consultas o cuidado personal",
  },
  {
    id: "ocio",
    label: "Entretenimiento",
    type: "expense",
    description: "Salidas, cine, snacks o tiempo libre",
  },
  {
    id: "otros_gastos",
    label: "Otros gastos",
    type: "expense",
    description: "Cualquier otro egreso cotidiano",
  },

  // Ingresos
  {
    id: "mesada",
    label: "Apoyo / Mesada",
    type: "income",
    description: "Dinero semanal o mensual asignado",
  },
  {
    id: "beca",
    label: "Beca",
    type: "income",
    description: "Apoyo académico o beca estudiantil",
  },
  {
    id: "salario",
    label: "Salario / Honorarios",
    type: "income",
    description: "Pago por trabajo, medio tiempo o proyecto",
  },
  {
    id: "venta",
    label: "Venta",
    type: "income",
    description: "Ingresos por venta de artículos o trabajos",
  },
  {
    id: "otros_ingresos",
    label: "Otros ingresos",
    type: "income",
    description: "Reembolsos, regalos o entradas adicionales",
  },
] as const;

const CATEGORY_MAP = new Map<CategoryId, CategoryOption>(
  CATEGORIES.map((category) => [category.id, category]),
);

export function getCategoriesByType(type: MovementType): CategoryOption[] {
  return CATEGORIES.filter((category) => category.type === type);
}

export function getCategoryById(id: CategoryId): CategoryOption {
  return (
    CATEGORY_MAP.get(id) ?? {
      id: "otros_gastos",
      label: "Otros",
      type: "expense",
      description: "",
    }
  );
}

export function getDefaultCategory(type: MovementType): CategoryId {
  return type === "expense" ? "alimentos" : "mesada";
}

export function isValidCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && CATEGORY_MAP.has(value as CategoryId);
}

export function isCategoryMatchingType(id: CategoryId, type: MovementType): boolean {
  const category = CATEGORY_MAP.get(id);
  return category ? category.type === type : false;
}
