import type { FieldConfig, FieldType, Operator, ValueKind } from "./types";

export type FieldTypeDef = { kind: ValueKind; operators: Operator[]; config: (keyof FieldConfig)[] };

const choiceOperators: Operator[] = ["is", "is_not", "is_any_of", "answered"];
const rangeOperators: Operator[] = ["at_least", "at_most", "answered"];

export const fieldTypes = {
  text: { kind: "string", operators: ["answered"], config: ["help", "placeholder", "minLength", "maxLength", "default"] },
  textarea: { kind: "string", operators: ["answered"], config: ["help", "placeholder", "minLength", "maxLength"] },
  number: { kind: "number", operators: rangeOperators, config: ["help", "placeholder", "unit", "integer", "min", "max", "default"] },
  select: { kind: "choice", operators: choiceOperators, config: ["help", "options", "default"] },
  radio: { kind: "choice", operators: choiceOperators, config: ["help", "options", "default"] },
  multiselect: { kind: "choices", operators: ["includes", "answered"], config: ["help", "options", "minItems", "maxItems"] },
  date: { kind: "date", operators: rangeOperators, config: ["help", "range"] },
  boolean: { kind: "boolean", operators: ["is", "answered"], config: ["help", "default"] },
  dimensions: { kind: "dimensions", operators: ["answered"], config: ["help", "unit", "max"] },
} satisfies Record<FieldType, FieldTypeDef>;

export function takesOptions(type: FieldType): boolean {
  const config: string[] = fieldTypes[type].config;
  return config.includes("options");
}

export function kindOf(type: FieldType): ValueKind {
  return fieldTypes[type].kind;
}
