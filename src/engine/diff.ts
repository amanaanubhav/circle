import { canonicalJson } from "./compile";
import type { Change, ChangeClass, CompiledField, CompiledSchema, Limits } from "./types";
import { checkValue } from "./validate";
import { isAnswered } from "./values";

// A sign of 1 means raising the bound tightens it, and -1 means lowering it does.
const bounds = [
  ["min", 1, "minimum"],
  ["minLength", 1, "minimum length"],
  ["minItems", 1, "minimum number of choices"],
  ["max", -1, "maximum"],
  ["maxLength", -1, "maximum length"],
  ["maxItems", -1, "maximum number of choices"],
] as const;

function reordered(before: string[], after: string[]): boolean {
  const kept = before.filter((k) => after.includes(k));
  return after.filter((k) => before.includes(k)).some((k, i) => k !== kept[i]);
}

function limitChanges(was: Limits, now: Limits, label: string, add: (c: ChangeClass, s: string) => void) {
  for (const [key, sign, name] of bounds) {
    const a = was[key];
    const b = now[key];
    if (a === b) continue;
    const tighter = b !== undefined && (a === undefined || (b - a) * sign > 0);
    add(tighter ? "new_only" : "safe", b === undefined ? `${label} has no ${name} now` : `${label} ${name} is now ${b}`);
  }
  if (!was.integer !== !now.integer) {
    add(now.integer ? "new_only" : "safe", `${label} now takes ${now.integer ? "whole numbers only" : "decimals"}`);
  }
  const range = now.range ?? "any";
  if ((was.range ?? "any") !== range) add(range === "any" ? "safe" : "new_only", `${label} range is now ${range}`);
}

function fieldChanges(was: CompiledField, now: CompiledField, draft: CompiledSchema): Change[] {
  const changes: Change[] = [];
  const add = (cls: ChangeClass, summary: string, affects?: Change["affects"]) =>
    changes.push({ class: cls, field: now.key, summary, after: now, affects });
  const label = now.label;
  if (was.kind !== now.kind) {
    add("blocked", `${was.label} changed type; make a new field instead`);
    return changes;
  }
  if (was.type !== now.type) add("safe", `${label} now shows as ${now.type === "radio" ? "radio buttons" : "a dropdown"}`);
  if (was.label !== now.label) add("safe", `${was.label} is now called ${label}`);
  if (was.help !== now.help) add("safe", `${label} help text changed`);
  if (was.placeholder !== now.placeholder) add("safe", `${label} placeholder changed`);
  if (was.group !== now.group) add("safe", `${label} moved to ${now.group}`);
  if (was.highlight !== now.highlight) add("safe", `${label} is ${now.highlight ? "now" : "no longer"} highlighted`);
  if (canonicalJson(was.default) !== canonicalJson(now.default)) add("safe", `${label} default changed`);
  if (was.unit !== now.unit) add("new_only", `${label} unit is now ${now.unit ?? "none"}`);
  if (was.requirement !== now.requirement) {
    if (now.requirement === "required") add("new_only", `${label} is now required`, "unanswered");
    else add("safe", `${label} is now ${now.requirement}`);
  }
  limitChanges(was.limits ?? {}, now.limits ?? {}, label, add);

  const options = new Map((now.options ?? []).map((o) => [o.value, o]));
  for (const old of was.options ?? []) {
    const option = options.get(old.value);
    if (option && option.label !== old.label) add("safe", `${label} option ${old.label} is now called ${option.label}`);
    if (option && old.retired && !option.retired) add("safe", `${label} option ${option.label} is offered again`);
    if (option && (!option.retired || old.retired)) continue;
    const user = draft.fields.find((f) =>
      f.showWhen?.rules.some(
        (r) => r.field === now.key && (r.value === old.value || (Array.isArray(r.value) && r.value.includes(old.value))),
      ),
    );
    if (user) add("blocked", `${user.label} has a rule on ${label} option ${old.label}; edit the rule first`);
    else add("new_only", `${label} option ${old.label} was ${option ? "retired" : "removed"}`, "option");
  }
  const oldValues = (was.options ?? []).map((o) => o.value);
  for (const option of options.values()) {
    if (!oldValues.includes(option.value)) add("safe", `${label} option ${option.label} was added`);
  }
  if (reordered(oldValues, [...options.keys()])) add("safe", `${label} options were reordered`);

  const a = was.showWhen;
  const b = now.showWhen;
  if (canonicalJson(a) !== canonicalJson(b)) {
    const narrowed =
      a?.match === "all" &&
      b?.match === "all" &&
      b.rules.every((r) => a.rules.some((x) => canonicalJson(x) === canonicalJson(r)));
    if (!b) add("safe", `${label} is now always asked`);
    else if (narrowed) add("safe", `A condition on ${label} was removed`);
    else add("new_only", a ? `${label} show-when rule changed` : `${label} is now asked only when its rule holds`);
  }

  if (changes.length === 0 && canonicalJson(was) !== canonicalJson(now)) add("new_only", `${label} changed`);
  return changes;
}

export function diff(live: CompiledSchema | null, draft: CompiledSchema): Change[] {
  const changes: Change[] = [];
  const before = new Map((live?.fields ?? []).map((f) => [f.key, f]));
  const after = new Set(draft.fields.map((f) => f.key));
  for (const was of before.values()) {
    if (after.has(was.key)) continue;
    const user = draft.fields.find((f) => f.showWhen?.rules.some((r) => r.field === was.key));
    changes.push(
      user
        ? { class: "blocked", field: was.key, summary: `${user.label} has a rule on ${was.label}; edit the rule first` }
        : { class: "new_only", field: was.key, summary: `${was.label} was removed` },
    );
  }
  for (const now of draft.fields) {
    const was = before.get(now.key);
    if (was) changes.push(...fieldChanges(was, now, draft));
    else if (now.requirement === "required") {
      changes.push({
        class: "new_only",
        field: now.key,
        summary: `${now.label} was added as a required field`,
        after: now,
        affects: "unanswered",
      });
    } else changes.push({ class: "safe", field: now.key, summary: `${now.label} was added`, after: now });
  }
  if (reordered([...before.keys()], [...after])) changes.push({ class: "safe", field: null, summary: "Fields were reordered" });
  return changes;
}

export function isAffected(change: Change, attributes: Record<string, unknown>): boolean {
  if (change.field === null) return false;
  const value = attributes[change.field];
  if (!change.after) return isAnswered(value);
  return checkValue(change.after, value, null) !== undefined;
}
