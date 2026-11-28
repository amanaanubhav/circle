import type { Condition, DraftField, Operator, Value } from "@/engine";

export type EditorRow = DraftField & { fieldId: number };

export const operatorLabels: Record<Operator, string> = {
  is: "is",
  is_not: "is not",
  is_any_of: "is any of",
  includes: "includes",
  at_least: "is at least",
  at_most: "is at most",
  answered: "is answered",
};

function valueWords(source: DraftField | undefined, value: Value | undefined): string {
  if (value === undefined) return "";
  const label = (v: string) => source?.config.options?.find((o) => o.value === v)?.label ?? v;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return value.map(label).join(" or ");
  if (typeof value === "string") return label(value);
  return String(value);
}

export function ruleText(condition: Condition, rows: DraftField[]): string {
  const parts = condition.rules.map((rule) => {
    const source = rows.find((row) => row.key === rule.field);
    return [source?.label ?? rule.field, operatorLabels[rule.op], valueWords(source, rule.value)].join(" ").trim();
  });
  return `Shown when ${parts.join(condition.match === "all" ? " and " : " or ")}`;
}

export function groupRows<T extends DraftField>(rows: T[]): T[] {
  const order = [...new Set(rows.map((row) => row.group))];
  return [...rows].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
}

export function canMove(rows: DraftField[], index: number, step: -1 | 1): boolean {
  return rows[index + step]?.group === rows[index].group;
}

export function moveRow<T extends DraftField>(rows: T[], index: number, step: -1 | 1): { rows: T[] } | { error: string } {
  const next = [...rows];
  [next[index], next[index + step]] = [next[index + step], next[index]];
  const [upper, lower] = step === -1 ? [next[index - 1], next[index]] : [next[index], next[index + 1]];
  if (upper.showWhen?.rules.some((rule) => rule.field === lower.key)) {
    return { error: `${upper.label} depends on ${lower.label}, so it has to stay below it` };
  }
  return { rows: next };
}

export function removeRow<T extends DraftField>(rows: T[], index: number): { rows: T[] } | { error: string } {
  const dependent = rows.find((row) => row.showWhen?.rules.some((rule) => rule.field === rows[index].key));
  if (dependent) return { error: `${dependent.label} depends on ${rows[index].label}. Edit the rule first.` };
  return { rows: rows.filter((_, i) => i !== index) };
}

// The server refuses both with a message that names neither, so the editor checks them before saving.
export function rowErrors(row: DraftField): { group?: string; options?: string } {
  const errors: { group?: string; options?: string } = {};
  if (!row.group.trim()) errors.group = "Enter the group";
  if (row.allowedOptions?.length === 0) errors.options = "Select at least one option";
  return errors;
}

export function toSaveRows(rows: EditorRow[]) {
  return rows.map((row) => ({
    fieldId: row.fieldId,
    group: row.group,
    requirement: row.requirement,
    showWhen: row.showWhen && row.showWhen.rules.length > 0 ? row.showWhen : null,
    allowedOptions: row.allowedOptions,
    highlight: row.highlight,
  }));
}
