import type { CompiledField, Value } from "./types";
import { isDate } from "./values";

// min2 leaves four-digit numbers such as years ungrouped: 2023, but 12,000.
const numbers = new Intl.NumberFormat("en-IN", { useGrouping: "min2" });
const dates = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const lists = new Intl.ListFormat("en-IN", { type: "conjunction" });
const rupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

function withUnit(text: string, unit: string | undefined): string {
  if (!unit) return text;
  return unit === "%" ? `${text}%` : `${text} ${unit}`;
}

export function formatValue(field: CompiledField, value: Value): string {
  const label = (v: string) => field.options?.find((o) => o.value === v)?.label ?? v;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return withUnit(numbers.format(value), field.unit);
  if (Array.isArray(value)) return lists.format(value.map(label));
  if (typeof value === "object") {
    return withUnit([value.l, value.w, value.h].map((n) => numbers.format(n)).join(" x "), field.unit);
  }
  if (field.kind === "date" && isDate(value)) return dates.format(new Date(`${value}T00:00:00Z`));
  return label(value);
}

// Cards list highlights without their labels, where a bare Yes, No, None or 86% would mean nothing.
export function formatHighlight(field: CompiledField, value: Value): string | null {
  if (typeof value === "boolean") return value ? field.label : null;
  const text = formatValue(field, value);
  if (text === "None") return null;
  return field.unit === "%" ? `${field.label} ${text}` : text;
}

export function formatInr(paise: number): string {
  return rupees.format(paise / 100);
}
