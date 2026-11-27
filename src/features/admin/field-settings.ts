import { fieldTypes, type FieldConfig, type FieldType } from "@/engine";

export type SettingKey =
  | "help"
  | "placeholder"
  | "unit"
  | "integer"
  | "min"
  | "max"
  | "minLength"
  | "maxLength"
  | "minItems"
  | "maxItems"
  | "range";

export type SettingsText = Partial<Record<SettingKey, string>>;

export const settingLabels: Record<SettingKey, string> = {
  help: "Help text",
  placeholder: "Placeholder",
  unit: "Unit",
  integer: "Whole numbers only",
  min: "Lowest value",
  max: "Highest value",
  minLength: "Fewest characters",
  maxLength: "Most characters",
  minItems: "Fewest choices",
  maxItems: "Most choices",
  range: "Allowed dates",
};

const order = Object.keys(settingLabels) as SettingKey[];
const wholeKeys = new Set<SettingKey>(["minLength", "maxLength", "minItems", "maxItems"]);
const numberKeys = new Set<SettingKey>(["min", "max", ...wholeKeys]);
// unit and integer change how stored values read, so they are set once when the field is created
const lockedKeys = new Set<SettingKey>(["unit", "integer"]);

export function settingsOf(type: FieldType, editing: boolean): SettingKey[] {
  const supported: string[] = fieldTypes[type].config;
  return order.filter((key) => supported.includes(key) && !(editing && lockedKeys.has(key)));
}

export function settingsText(config: FieldConfig): SettingsText {
  const text: SettingsText = {};
  for (const key of order) {
    const value = config[key];
    if (value !== undefined) text[key] = String(value);
  }
  return text;
}

export function toConfig(type: FieldType, text: SettingsText, editing: boolean) {
  const config: FieldConfig = {};
  const errors: Partial<Record<SettingKey, string>> = {};
  for (const key of settingsOf(type, editing)) {
    const value = text[key]?.trim() ?? "";
    if (value === "") continue;
    if (key === "integer") {
      if (value === "true") config.integer = true;
    } else if (key === "range") {
      if (value === "past" || value === "future") config.range = value;
    } else if (numberKeys.has(key)) {
      const n = Number(value);
      if (!Number.isFinite(n) || (wholeKeys.has(key) && !Number.isInteger(n))) {
        errors[key] = `${settingLabels[key]} must be a ${wholeKeys.has(key) ? "whole number" : "number"}`;
      } else {
        Object.assign(config, { [key]: n });
      }
    } else {
      Object.assign(config, { [key]: value });
    }
  }
  return { config, errors };
}

export function keyFrom(label: string, taken: Set<string>): string {
  let base = label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  if (!/^[a-z]/.test(base)) base = `field_${base}`.replace(/_$/, "");
  base = base.slice(0, 36).replace(/_$/, "");
  let key = base;
  for (let n = 2; taken.has(key); n++) key = `${base}_${n}`;
  return key;
}
