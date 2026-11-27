export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "radio"
  | "multiselect"
  | "date"
  | "boolean"
  | "dimensions";

export type ValueKind = "string" | "number" | "boolean" | "date" | "choice" | "choices" | "dimensions";

export type Requirement = "required" | "recommended" | "optional";

export type Dimensions = { l: number; w: number; h: number };

export type Value = string | number | boolean | string[] | Dimensions;

export type Option = { value: string; label: string; retired?: boolean };

export type Operator = "is" | "is_not" | "is_any_of" | "includes" | "at_least" | "at_most" | "answered";

export type Rule = { field: string; op: Operator; value?: Value };

export type Condition = { match: "all" | "any"; rules: Rule[] };

export type FieldConfig = {
  help?: string;
  placeholder?: string;
  unit?: string;
  integer?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  range?: "any" | "past" | "future";
  default?: Value;
  options?: Option[];
};

export type Limits = Pick<
  FieldConfig,
  "integer" | "min" | "max" | "minLength" | "maxLength" | "minItems" | "maxItems" | "range"
>;

export type DraftField = {
  key: string;
  label: string;
  type: FieldType;
  config: FieldConfig;
  retired: boolean;
  group: string;
  requirement: Requirement;
  showWhen: Condition | null;
  allowedOptions: string[] | null;
  highlight: boolean;
};

export type CompiledField = {
  key: string;
  label: string;
  type: FieldType;
  kind: ValueKind;
  group: string;
  requirement: Requirement;
  highlight: boolean;
  help?: string;
  placeholder?: string;
  unit?: string;
  default?: Value;
  options?: Option[];
  limits?: Limits;
  showWhen?: Condition;
};

export type CompiledSchema = { fields: CompiledField[] };

export type Diagnostic = { field: string | null; message: string };

export type ChangeClass = "safe" | "new_only" | "blocked";

export type Change = {
  class: ChangeClass;
  field: string | null;
  summary: string;
  after?: CompiledField;
  affects?: "unanswered" | "option";
};

export type ValidationResult =
  | { ok: true; values: Record<string, Value> }
  | { ok: false; errors: Record<string, string> };

export type RawInput = string | string[] | { l: string; w: string; h: string };
