import { useMemo, useState } from "react";
import { validate, visibleFields } from "@/engine";
import type { CompiledSchema, RawInput, Value } from "@/engine";
import { todayInIndia } from "@/lib/today";
import { typedValues } from "./typed-values";

function check(schema: CompiledSchema, values: Record<string, Value>): Record<string, string> {
  const result = validate(schema, values, todayInIndia());
  return result.ok ? {} : result.errors;
}

export function useSchemaForm(schema: CompiledSchema, initialRaw: Record<string, RawInput> = {}) {
  const [raw, setRaw] = useState(initialRaw);
  const [shown, setShown] = useState<Record<string, string>>({});
  const values = useMemo(() => typedValues(schema, raw), [schema, raw]);
  const visible = useMemo(() => visibleFields(schema, values), [schema, values]);
  const errors = Object.fromEntries(Object.entries(shown).filter(([key]) => visible.has(key)));

  function recheck(key: string, against: Record<string, Value>) {
    const message = check(schema, against)[key];
    setShown((current) => {
      const next = { ...current };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });
  }

  function onChange(key: string, input: RawInput) {
    const next = { ...raw, [key]: input };
    setRaw(next);
    if (key in shown) recheck(key, typedValues(schema, next));
  }

  function onBlur(key: string) {
    recheck(key, values);
  }

  function validateAll(): { id: string; message: string }[] {
    const all = check(schema, values);
    setShown(all);
    return schema.fields.filter((field) => all[field.key]).map((field) => ({ id: `f-${field.key}`, message: all[field.key] }));
  }

  return { raw, values, visible, errors, onChange, onBlur, validateAll };
}
