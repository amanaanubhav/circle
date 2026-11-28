import { visibleFields, type CompiledField, type CompiledSchema, type Value } from "@/engine";

export function answeredFields(schema: CompiledSchema, values: Record<string, Value>): CompiledField[] {
  const visible = visibleFields(schema, values);
  return schema.fields.filter((field) => visible.has(field.key) && values[field.key] !== undefined);
}
