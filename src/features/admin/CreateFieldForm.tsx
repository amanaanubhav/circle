"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { fieldTypes, type FieldType } from "@/engine";
import { createField } from "@/server/admin/actions";
import { Button } from "@/ui/Button";
import { ErrorSummary } from "@/ui/ErrorSummary";
import { Field } from "@/ui/Field";
import { Select } from "@/ui/Select";
import { Textarea } from "@/ui/Textarea";
import { TextInput } from "@/ui/TextInput";
import { keyFrom, toConfig, type SettingKey, type SettingsText } from "./field-settings";
import { SettingInputs } from "./SettingInputs";
import { typeLabels } from "./type-labels";

const typeOptions = Object.entries(typeLabels).map(([value, label]) => ({ value, label }));

type Props = { takenKeys: string[]; onCreated?: (id: number) => void };

export function CreateFieldForm({ takenKeys, onCreated }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [label, setLabel] = useState("");
  const [type, setType] = useState<FieldType | "">("");
  const [settings, setSettings] = useState<SettingsText>({});
  const [options, setOptions] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [settingErrors, setSettingErrors] = useState<Partial<Record<SettingKey, string>>>({});
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState("");

  const key = keyFrom(label, new Set(takenKeys));
  const supported: string[] = type ? fieldTypes[type].config : [];
  const hasOptions = supported.includes("options");
  const summary = [
    ...Object.entries(errors).map(([id, message]) => ({ id, message })),
    ...Object.entries(settingErrors).map(([id, message]) => ({ id: `setting-${id}`, message })),
  ];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const optionList = options.split("\n").map((line) => line.trim()).filter(Boolean);
    const next: Record<string, string> = {};
    if (!label.trim()) next["field-label"] = "Enter the label";
    if (!type) next["field-type"] = "Select the type";
    if (hasOptions && optionList.length < 2) next["field-options"] = "Add at least two options";
    const parsed = type ? toConfig(type, settings, false) : { config: {}, errors: {} };
    setErrors(next);
    setSettingErrors(parsed.errors);
    setFailure("");
    setAttempt((n) => n + 1);
    if (!type || Object.keys(next).length > 0 || Object.keys(parsed.errors).length > 0) return;
    startTransition(async () => {
      const result = await createField({ label, type, config: parsed.config, options: hasOptions ? optionList : [] });
      if (!result.ok) setFailure(result.message);
      else if (onCreated) onCreated(result.data.id);
      else router.push("/admin/fields");
    });
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-form space-y-6">
      {summary.length > 0 && <ErrorSummary key={attempt} errors={summary} />}
      <Field
        id="field-label"
        label="Label"
        requirement="required"
        help="Write it as a noun: Battery health"
        error={errors["field-label"]}
      >
        {(control) => <TextInput {...control} value={label} onChange={setLabel} maxLength={80} autoComplete="off" />}
      </Field>
      <div>
        <p className="text-label">Key</p>
        <p className="mt-1.5 text-small text-muted">Made from the label. It cannot change once the field is created.</p>
        <p className="mt-1.5 min-h-6 font-mono">{label.trim() && key}</p>
      </div>
      <Field id="field-type" label="Type" requirement="required" error={errors["field-type"]}>
        {(control) => (
          <Select {...control} value={type} onChange={(next) => setType(next as FieldType | "")} options={typeOptions} />
        )}
      </Field>
      {hasOptions && (
        <Field
          id="field-options"
          label="Options"
          requirement="required"
          help={type === "multiselect" ? "One per line" : "One per line. Radios suit 2 to 5 options"}
          error={errors["field-options"]}
        >
          {(control) => <Textarea {...control} rows={6} value={options} onChange={setOptions} />}
        </Field>
      )}
      {type && (
        <SettingInputs
          type={type}
          editing={false}
          value={settings}
          errors={settingErrors}
          onChange={(name, value) => setSettings((current) => ({ ...current, [name]: value }))}
        />
      )}
      {failure && (
        <p role="alert" className="font-medium text-serial">
          {failure}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Create field
      </Button>
    </form>
  );
}
