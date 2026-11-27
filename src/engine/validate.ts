import type { CompiledField, CompiledSchema, ValidationResult, Value } from "./types";
import { isAnswered, isDate, isDimensions, isLiveOption } from "./values";
import { visibleFields } from "./visibility";

function noun(label: string): string {
  return /^[A-Z]{2}/.test(label) ? label : label.charAt(0).toLowerCase() + label.slice(1);
}

function bounds(label: string, value: number, min: number | undefined, max: number | undefined): string | undefined {
  if ((min === undefined || value >= min) && (max === undefined || value <= max)) return;
  if (min !== undefined && max !== undefined) return `${label} must be between ${min} and ${max}`;
  return min !== undefined ? `${label} must be at least ${min}` : `${label} must be at most ${max}`;
}

// today is null when rechecking stored values: a date range applies on the day of entry only.
export function checkValue(field: CompiledField, value: unknown, today: string | null): string | undefined {
  const { label, kind } = field;
  const limits = field.limits ?? {};
  if (!isAnswered(value)) {
    if (field.requirement !== "required") return;
    if (kind === "boolean") return `Select yes or no for ${noun(label)}`;
    return `${kind === "choice" || kind === "choices" ? "Select" : "Enter"} the ${noun(label)}`;
  }
  switch (kind) {
    case "string": {
      if (typeof value !== "string") return `Enter the ${noun(label)}`;
      const length = value.trim().length;
      if (limits.maxLength !== undefined && length > limits.maxLength) {
        return `${label} must be ${limits.maxLength} characters or fewer`;
      }
      if (limits.minLength !== undefined && length < limits.minLength) {
        return `${label} must be at least ${limits.minLength} characters`;
      }
      return;
    }
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value)) return `${label} must be a number`;
      if (limits.integer && !Number.isInteger(value)) return `${label} must be a whole number`;
      return bounds(label, value, limits.min, limits.max);
    case "choice":
      return isLiveOption(field, value) ? undefined : `Select the ${noun(label)}`;
    case "choices":
      if (!Array.isArray(value) || new Set(value).size !== value.length || !value.every((v) => isLiveOption(field, v))) {
        return `Select the ${noun(label)}`;
      }
      if (limits.minItems !== undefined && value.length < limits.minItems) {
        return `Select at least ${limits.minItems} for the ${noun(label)}`;
      }
      if (limits.maxItems !== undefined && value.length > limits.maxItems) {
        return `Select at most ${limits.maxItems} for the ${noun(label)}`;
      }
      return;
    case "boolean":
      return typeof value === "boolean" ? undefined : `Select yes or no for ${noun(label)}`;
    case "date":
      if (!isDate(value)) return `Enter the ${noun(label)} as a date`;
      if (today !== null && limits.range === "future" && value < today) return `${label} must be today or later`;
      if (today !== null && limits.range === "past" && value > today) return `${label} must be today or earlier`;
      return;
    case "dimensions": {
      if (!isDimensions(value) || [value.l, value.w, value.h].some((side) => side <= 0)) {
        return `Enter the ${noun(label)} as three numbers above zero`;
      }
      const max = limits.max;
      if (max !== undefined && [value.l, value.w, value.h].some((side) => side > max)) {
        return `Each side of the ${noun(label)} must be ${max}${field.unit ? ` ${field.unit}` : ""} or less`;
      }
      return;
    }
  }
}

function clean(field: CompiledField, value: Value): Value {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return (field.options ?? []).map((o) => o.value).filter((v) => value.includes(v));
  return value;
}

export function validate(schema: CompiledSchema, values: Record<string, unknown>, today: string): ValidationResult {
  const errors: Record<string, string> = {};
  const cleaned: Record<string, Value> = {};
  const keys = new Set(schema.fields.map((f) => f.key));
  for (const key of Object.keys(values)) {
    if (!keys.has(key)) errors[key] = "This is not a field of this form";
  }
  const visible = visibleFields(schema, values);
  for (const field of schema.fields) {
    if (!visible.has(field.key)) continue;
    const value = values[field.key];
    const error = checkValue(field, value, today);
    if (error) errors[field.key] = error;
    else if (isAnswered(value)) cleaned[field.key] = clean(field, value as Value);
  }
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, values: cleaned };
}
