import { kindOf } from "./registry";
import type { CompiledField, FieldType } from "./types";

export function field(key: string, type: FieldType, extra: Partial<CompiledField> = {}): CompiledField {
  const label = key.charAt(0).toUpperCase() + key.slice(1).replaceAll("_", " ");
  return { key, label, type, kind: kindOf(type), group: "details", requirement: "optional", highlight: false, ...extra };
}

export const storageOptions = [
  { value: "64gb", label: "64 GB" },
  { value: "128gb", label: "128 GB" },
  { value: "32gb", label: "32 GB", retired: true },
];
