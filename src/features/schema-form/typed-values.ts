import { fromInput } from "@/engine";
import type { CompiledSchema, RawInput, Value } from "@/engine";

export function typedValues(schema: CompiledSchema, raw: Record<string, RawInput>): Record<string, Value> {
  const values: Record<string, Value> = {};
  for (const field of schema.fields) {
    const input = raw[field.key];
    const value = input === undefined ? undefined : fromInput(field, input);
    if (value !== undefined) values[field.key] = value;
  }
  return values;
}
