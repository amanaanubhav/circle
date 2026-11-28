"use client";

import { toInput, visibleFields } from "@/engine";
import type { CompiledField, CompiledSchema, Option, RawInput } from "@/engine";
import { CheckboxGroup } from "@/ui/CheckboxGroup";
import { DateInput } from "@/ui/DateInput";
import { DimensionsInput } from "@/ui/DimensionsInput";
import { Field } from "@/ui/Field";
import { RadioGroup } from "@/ui/RadioGroup";
import { Select } from "@/ui/Select";
import { Textarea } from "@/ui/Textarea";
import { TextInput } from "@/ui/TextInput";
import { typedValues } from "./typed-values";

type Props = {
  schema: CompiledSchema;
  raw: Record<string, RawInput>;
  errors: Record<string, string>;
  onChange: (key: string, raw: RawInput) => void;
  onBlur: (key: string) => void;
};

type ControlProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean };

const yesNo: Option[] = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

const groupTypes = new Set(["radio", "multiselect", "boolean", "dimensions"]);

function labelOf(field: CompiledField): string {
  if (!field.unit) return field.label;
  return `${field.label}, in ${field.unit === "%" ? "percent" : field.unit}`;
}

function Control({ field, raw, control, onChange }: {
  field: CompiledField;
  raw: RawInput;
  control: ControlProps;
  onChange: (raw: RawInput) => void;
}) {
  const text = typeof raw === "string" ? raw : "";
  const list = Array.isArray(raw) ? raw : [];
  // A retired option stays offered only to a listing that already has it.
  const options = (field.options ?? []).filter((o) => !o.retired || o.value === text || list.includes(o.value));

  switch (field.type) {
    case "text":
      return <TextInput {...control} value={text} onChange={onChange} placeholder={field.placeholder} />;
    case "textarea":
      return (
        <Textarea
          {...control}
          value={text}
          onChange={onChange}
          placeholder={field.placeholder}
          limit={field.limits?.maxLength}
        />
      );
    case "number":
      return (
        <TextInput
          {...control}
          inputMode={field.limits?.integer ? "numeric" : "decimal"}
          value={text}
          onChange={onChange}
          placeholder={field.placeholder}
          suffix={field.unit}
        />
      );
    case "select":
      return <Select {...control} value={text} onChange={onChange} options={options} />;
    case "radio":
      return <RadioGroup id={control.id} value={text} onChange={onChange} options={options} />;
    case "boolean":
      return <RadioGroup id={control.id} value={text} onChange={onChange} options={yesNo} />;
    case "multiselect":
      return <CheckboxGroup id={control.id} value={list} onChange={onChange} options={options} />;
    case "date":
      return <DateInput {...control} value={text} onChange={onChange} />;
    case "dimensions":
      return (
        <DimensionsInput
          {...control}
          value={typeof raw === "object" && !Array.isArray(raw) ? raw : { l: "", w: "", h: "" }}
          onChange={onChange}
          unit={field.unit ?? ""}
        />
      );
  }
}

export function SchemaForm({ schema, raw, errors, onChange, onBlur }: Props) {
  const visible = visibleFields(schema, typedValues(schema, raw));
  const fields = schema.fields.filter((field) => visible.has(field.key));
  const groups = [...new Set(fields.map((field) => field.group))];

  return (
    <div className="space-y-10">
      {groups.map((group) => (
        <section key={group}>
          <h2 className="text-lead">{group}</h2>
          <div className="mt-4 space-y-6">
            {fields
              .filter((field) => field.group === group)
              .map((field) => (
                <div
                  key={field.key}
                  // focusout bubbles, so moving between radios or dimension boxes is not leaving the field.
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) onBlur(field.key);
                  }}
                  className={field.showWhen ? "border-l-2 border-rule pl-4" : undefined}
                >
                  <Field
                    id={`f-${field.key}`}
                    label={labelOf(field)}
                    requirement={field.requirement}
                    help={field.help}
                    error={errors[field.key]}
                    group={groupTypes.has(field.type)}
                  >
                    {(control) => (
                      <Control
                        field={field}
                        raw={raw[field.key] ?? toInput(field, undefined)}
                        control={control}
                        onChange={(next) => onChange(field.key, next)}
                      />
                    )}
                  </Field>
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
