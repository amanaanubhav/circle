import type { FieldType } from "@/engine";
import { Field } from "@/ui/Field";
import { RadioGroup } from "@/ui/RadioGroup";
import { Textarea } from "@/ui/Textarea";
import { TextInput } from "@/ui/TextInput";
import { settingLabels, settingsOf, type SettingKey, type SettingsText } from "./field-settings";

type Props = {
  type: FieldType;
  editing: boolean;
  value: SettingsText;
  errors: Partial<Record<SettingKey, string>>;
  onChange: (key: SettingKey, value: string) => void;
};

const ranges = [
  { value: "any", label: "Any date" },
  { value: "past", label: "Today or earlier" },
  { value: "future", label: "Today or later" },
];

export function SettingInputs({ type, editing, value, errors, onChange }: Props) {
  return settingsOf(type, editing).map((key) => {
    const id = `setting-${key}`;
    if (key === "integer") {
      return (
        <label key={key} className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={value.integer === "true"}
            onChange={(event) => onChange(key, event.target.checked ? "true" : "")}
            className="size-5 shrink-0"
          />
          {settingLabels.integer}
        </label>
      );
    }
    return (
      <Field
        key={key}
        id={id}
        label={settingLabels[key]}
        requirement="optional"
        error={errors[key]}
        group={key === "range"}
      >
        {(control) =>
          key === "range" ? (
            <RadioGroup id={id} options={ranges} value={value.range ?? "any"} onChange={(next) => onChange(key, next)} />
          ) : key === "help" ? (
            <Textarea {...control} rows={2} limit={300} value={value.help ?? ""} onChange={(next) => onChange(key, next)} />
          ) : (
            <TextInput
              {...control}
              inputMode={key === "unit" || key === "placeholder" ? undefined : "decimal"}
              value={value[key] ?? ""}
              onChange={(next) => onChange(key, next)}
            />
          )
        }
      </Field>
    );
  });
}
