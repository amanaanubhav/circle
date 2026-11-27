import { visibleFields } from "@/engine";
import type { CompiledSchema, Value } from "@/engine";

export function completeness(schema: CompiledSchema, values: Record<string, Value>) {
  const visible = visibleFields(schema, values);
  const counted = schema.fields.filter((field) => visible.has(field.key) && field.requirement !== "optional");
  const missing = counted.filter((field) => values[field.key] === undefined);
  return {
    answered: counted.length - missing.length,
    total: counted.length,
    missingRecommended: missing.filter((field) => field.requirement === "recommended").map((field) => field.label),
  };
}
