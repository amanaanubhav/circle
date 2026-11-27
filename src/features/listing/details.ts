import { visibleFields } from "@/engine";
import type { CompiledField, CompiledSchema, Value } from "@/engine";

export function answeredFields(schema: CompiledSchema, values: Record<string, Value>): CompiledField[] {
  const visible = visibleFields(schema, values);
  return schema.fields.filter((field) => visible.has(field.key) && values[field.key] !== undefined);
}
