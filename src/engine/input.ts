import type { CompiledField, RawInput, Value } from "./types";
import { isDimensions } from "./values";

const decimal = /^-?(\d+\.?\d*|\.\d+)$/;

function toNumber(text: string): number {
  return decimal.test(text.trim()) ? Number(text.trim()) : Number.NaN;
}

export function fromInput(field: CompiledField, raw: RawInput): Value | undefined {
  if (Array.isArray(raw)) return raw.length > 0 ? raw : undefined;
  if (typeof raw !== "string") {
    if (!raw.l.trim() && !raw.w.trim() && !raw.h.trim()) return undefined;
    return { l: toNumber(raw.l), w: toNumber(raw.w), h: toNumber(raw.h) };
  }
  const text = raw.trim();
  if (!text) return undefined;
  if (field.kind === "number") return decimal.test(text) ? Number(text) : raw;
  if (field.kind === "boolean") return text === "true" ? true : text === "false" ? false : raw;
  return raw;
}

export function toInput(field: CompiledField, value: Value | undefined): RawInput {
  if (field.kind === "choices") return Array.isArray(value) ? value : [];
  if (field.kind === "dimensions") {
    return isDimensions(value) ? { l: String(value.l), w: String(value.w), h: String(value.h) } : { l: "", w: "", h: "" };
  }
  return value === undefined || typeof value === "object" ? "" : String(value);
}
