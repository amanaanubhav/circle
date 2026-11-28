import { fieldTypes, takesOptions, type FieldTypeDef } from "./registry";
import type { CompiledField, CompiledSchema, Diagnostic, DraftField, FieldConfig, Limits, Operator, Rule } from "./types";
import { checkValue } from "./validate";
import { isDate, isLiveOption } from "./values";

const limitKeys = ["integer", "min", "max", "minLength", "maxLength", "minItems", "maxItems", "range"] as const;
const ranges = [
  ["min", "max"],
  ["minLength", "maxLength"],
  ["minItems", "maxItems"],
] as const;

export function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_, v: unknown) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v,
  );
}

function ruleValueFits(source: CompiledField, rule: Rule): boolean {
  switch (rule.op) {
    case "answered":
      return rule.value === undefined;
    case "is_any_of":
      return Array.isArray(rule.value) && rule.value.length > 0 && rule.value.every((v) => isLiveOption(source, v));
    case "at_least":
    case "at_most":
      return source.kind === "number" ? typeof rule.value === "number" && Number.isFinite(rule.value) : isDate(rule.value);
    default:
      return source.kind === "boolean" ? typeof rule.value === "boolean" : isLiveOption(source, rule.value);
  }
}

function build(draft: DraftField): CompiledField {
  const def: FieldTypeDef = fieldTypes[draft.type];
  const pick = <K extends keyof FieldConfig>(keys: readonly K[]) =>
    Object.fromEntries(
      keys.filter((k) => def.config.includes(k) && draft.config[k] !== undefined).map((k) => [k, draft.config[k]]),
    ) as Pick<FieldConfig, K>;
  const field: CompiledField = {
    key: draft.key,
    label: draft.label,
    type: draft.type,
    kind: def.kind,
    group: draft.group,
    requirement: draft.requirement,
    highlight: draft.highlight,
    ...pick(["help", "placeholder", "unit", "default"]),
  };
  const limits: Limits = pick(limitKeys);
  if (Object.keys(limits).length > 0) field.limits = limits;
  if (takesOptions(draft.type)) {
    const allowed = draft.allowedOptions;
    field.options = (draft.config.options ?? [])
      .filter((o) => allowed === null || allowed.includes(o.value))
      .map((o) => (o.retired ? { value: o.value, label: o.label, retired: true } : { value: o.value, label: o.label }));
  }
  if (draft.showWhen && draft.showWhen.rules.length > 0) field.showWhen = draft.showWhen;
  return field;
}

export function compile(draft: DraftField[]): { schema: CompiledSchema; diagnostics: Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];
  const compiled = new Map<string, CompiledField>();
  const retired = new Set(draft.filter((d) => d.retired).map((d) => d.key));
  for (const row of draft) {
    if (row.retired) continue;
    const report = (message: string) => diagnostics.push({ field: row.key, message });
    if (compiled.has(row.key)) {
      report(`${row.label} uses the key ${row.key}, which another field already has`);
      continue;
    }
    const field = build(row);
    const limits = field.limits ?? {};
    for (const [low, high] of ranges) {
      const min = limits[low];
      const max = limits[high];
      if (min !== undefined && max !== undefined && min > max) report(`${field.label} has a minimum above its maximum`);
    }
    if (field.options && field.options.filter((o) => !o.retired).length < 2) {
      report(`${field.label} needs at least two options`);
    }
    if (field.default !== undefined && checkValue(field, field.default, null)) {
      report(`The default of ${field.label} is outside its limits or options`);
      delete field.default;
    }
    for (const rule of field.showWhen?.rules ?? []) {
      const source = compiled.get(rule.field);
      const offered: Operator[] = source ? fieldTypes[source.type].operators : [];
      if (!source) {
        const why = retired.has(rule.field)
          ? "is retired"
          : draft.some((d) => d.key === rule.field)
            ? "comes after it"
            : "does not exist";
        report(`${field.label} depends on ${rule.field}, which ${why}`);
      } else if (!offered.includes(rule.op)) {
        report(`${field.label} uses ${rule.op}, which ${source.label} does not offer`);
      } else if (!ruleValueFits(source, rule)) {
        report(`${field.label} depends on a value ${source.label} cannot take`);
      }
    }
    compiled.set(row.key, field);
  }
  return { schema: { fields: [...compiled.values()] }, diagnostics };
}
