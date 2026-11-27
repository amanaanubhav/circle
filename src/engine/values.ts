import type { CompiledField, Dimensions } from "./types";

export function isAnswered(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === "string") return value.trim() !== "";
  return !Array.isArray(value) || value.length > 0;
}

export function isDimensions(value: unknown): value is Dimensions {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort().join();
  return keys === "h,l,w" && Object.values(value).every((n) => typeof n === "number" && Number.isFinite(n));
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function isLiveOption(field: CompiledField, value: unknown): boolean {
  return field.options?.some((option) => option.value === value && !option.retired) ?? false;
}
