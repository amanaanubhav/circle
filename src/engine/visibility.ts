import type { CompiledSchema, Rule } from "./types";
import { isAnswered } from "./values";

function compare(a: unknown, b: unknown): number | undefined {
  if (typeof a === "number" && typeof b === "number") return a - b;
  if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
}

function holds(rule: Rule, value: unknown): boolean {
  if (rule.op === "answered") return isAnswered(value);
  if (!isAnswered(value)) return false;
  switch (rule.op) {
    case "is":
      return value === rule.value;
    case "is_not":
      return value !== rule.value;
    case "is_any_of":
      return Array.isArray(rule.value) && typeof value === "string" && rule.value.includes(value);
    case "includes":
      return Array.isArray(value) && value.includes(rule.value);
    case "at_least":
    case "at_most": {
      const order = compare(value, rule.value);
      return order !== undefined && (rule.op === "at_least" ? order >= 0 : order <= 0);
    }
  }
}

export function visibleFields(schema: CompiledSchema, values: Record<string, unknown>): Set<string> {
  const visible = new Set<string>();
  for (const field of schema.fields) {
    const when = field.showWhen;
    const test = (rule: Rule) => holds(rule, visible.has(rule.field) ? values[rule.field] : undefined);
    if (!when || (when.match === "all" ? when.rules.every(test) : when.rules.some(test))) visible.add(field.key);
  }
  return visible;
}
