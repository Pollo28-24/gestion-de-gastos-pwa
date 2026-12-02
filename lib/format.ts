const mxnFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateTimeFormatter = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatCurrency(cents: number): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return mxnFormatter.format(safeCents / 100);
}

export function formatPercentage(percentage: number): string {
  if (!Number.isFinite(percentage) || percentage <= 0) return "0%";
  const rounded = Math.round(percentage * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export function formatShortDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return "Reciente";
  return dateTimeFormatter.format(parsed);
}

const MAX_CENTS = 999_999_999; // $9,999,999.99

/**
 * Convierte un texto ingresado por el usuario (ej. "150", "1,250.50") en centavos enteros.
 * Devuelve null si es vacío, inválido, menor o igual a 0 o excede dos decimales.
 */
export function parseAmountToCents(rawInput: string): number | null {
  const cleaned = rawInput.trim().replace(/\s+/g, "").replace(/,/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  const cents = Math.round(parsed * 100);
  if (cents <= 0 || cents > MAX_CENTS) {
    return null;
  }

  return cents;
}

export function centsToInputValue(cents: number): string {
  if (!Number.isFinite(cents) || cents <= 0) return "";
  return (cents / 100).toFixed(2);
}
