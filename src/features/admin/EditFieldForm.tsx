"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { fieldTypes } from "@/engine";
import { retireField, retireOption, updateField } from "@/server/admin/actions";
import type { ActionResult } from "@/server/admin/admin-action";
import type { listFields } from "@/server/admin/fields";
import { Button } from "@/ui/Button";
import { ErrorSummary } from "@/ui/ErrorSummary";
import { Field } from "@/ui/Field";
import { Textarea } from "@/ui/Textarea";
import { TextInput } from "@/ui/TextInput";
import { settingsText, toConfig, type SettingKey, type SettingsText } from "./field-settings";
import { plural } from "./plural";
import { SettingInputs } from "./SettingInputs";
import { typeLabels } from "./type-labels";

type ListedField = Awaited<ReturnType<typeof listFields>>[number];

type ConfirmProps = { question: string; action: string; pending: boolean; onConfirm: () => void; onCancel: () => void };

function Confirm({ question, action, pending, onConfirm, onCancel }: ConfirmProps) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <div>
      <p ref={ref} tabIndex={-1} className="font-medium outline-none">
        {question}
      </p>
      <div className="mt-2 flex flex-wrap gap-4">
        <Button type="button" variant="secondary" disabled={pending} onClick={onConfirm}>
          {action}
        </Button>
        <Button type="button" variant="quiet" disabled={pending} onClick={onCancel}>
          Keep it
        </Button>
      </div>
    </div>
  );
}

export function EditFieldForm({ field }: { field: ListedField }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const options = field.config.options ?? [];
  const [label, setLabel] = useState(field.label);
  const [settings, setSettings] = useState<SettingsText>(() => settingsText(field.config));
  const [labels, setLabels] = useState(() => Object.fromEntries(options.map((o) => [o.value, o.label])));
  const [added, setAdded] = useState("");
  const [settingErrors, setSettingErrors] = useState<Partial<Record<SettingKey, string>>>({});
  const [labelError, setLabelError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState("");
  const [retiringOption, setRetiringOption] = useState<string | null>(null);
  const [retiringField, setRetiringField] = useState(false);
  const supported: string[] = fieldTypes[field.type].config;
  const summary = [
    ...(labelError ? [{ id: "field-label", message: labelError }] : []),
    ...Object.entries(settingErrors).map(([id, message]) => ({ id: `setting-${id}`, message })),
  ];

  function run(action: () => Promise<ActionResult<unknown>>, then: () => void) {
    setFailure("");
    startTransition(async () => {
      const result = await action();
      if (result.ok) then();
      else setFailure(result.message);
    });
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = toConfig(field.type, settings, true);
    const missing = label.trim() ? "" : "Enter the label";
    setLabelError(missing);
    setSettingErrors(parsed.errors);
    setAttempt((n) => n + 1);
    if (missing || Object.keys(parsed.errors).length > 0) return;
    run(
      () =>
        updateField({
          id: field.id,
          label,
          config: parsed.config,
          addOptions: added.split("\n").map((line) => line.trim()).filter(Boolean),
          relabelOptions: options
            .filter((o) => labels[o.value].trim() && labels[o.value] !== o.label)
            .map((o) => ({ value: o.value, label: labels[o.value] })),
        }),
      () => router.push("/admin/fields"),
    );
  }

  const listings = plural(field.listingCount, "listing", "listings");
  const categories = plural(field.usedIn.length, "category", "categories");

  return (
    <div className="max-w-form space-y-12">
      <form onSubmit={save} noValidate className="space-y-6">
        {summary.length > 0 && <ErrorSummary key={attempt} errors={summary} />}
        <Field id="field-label" label="Label" requirement="required" help="Write it as a noun: Battery health" error={labelError}>
          {(control) => <TextInput {...control} value={label} onChange={setLabel} maxLength={80} autoComplete="off" />}
        </Field>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-muted">Key</dt>
          <dd className="font-mono">{field.key}</dd>
          <dt className="text-muted">Type</dt>
          <dd>{typeLabels[field.type]}</dd>
        </dl>
        <SettingInputs
          type={field.type}
          editing
          value={settings}
          errors={settingErrors}
          onChange={(name, value) => setSettings((current) => ({ ...current, [name]: value }))}
        />
        {supported.includes("options") && (
          <fieldset>
            <legend className="text-label">Options</legend>
            <p className="text-small text-muted">
              A retired option is gone from new forms. Listings that use it keep showing it.
            </p>
            <ul className="mt-3 space-y-2">
              {options.map((option) => (
                <li key={option.value} className="space-y-2">
                  <div className="flex items-center gap-3">
                    <TextInput
                      aria-label={`Label for option ${option.label}`}
                      value={labels[option.value]}
                      onChange={(next) => setLabels((current) => ({ ...current, [option.value]: next }))}
                      maxLength={80}
                    />
                    {option.retired ? (
                      <span className="w-24 shrink-0 text-small text-muted">Retired</span>
                    ) : (
                      <span className="w-24 shrink-0">
                        <Button type="button" variant="quiet" disabled={pending} onClick={() => setRetiringOption(option.value)}>
                          Retire<span className="sr-only"> {option.label}</span>
                        </Button>
                      </span>
                    )}
                  </div>
                  {retiringOption === option.value && (
                    <Confirm
                      question={`Retire ${option.label}? New forms will no longer offer it. ${field.label} is used by ${listings}, and those with ${option.label} keep their value.`}
                      action="Retire option"
                      pending={pending}
                      onConfirm={() => {
                        setRetiringOption(null);
                        run(() => retireOption({ id: field.id, value: option.value }), () => router.refresh());
                      }}
                      onCancel={() => setRetiringOption(null)}
                    />
                  )}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              <Field id="field-add-options" label="Add options" requirement="optional" help="One per line">
                {(control) => <Textarea {...control} rows={3} value={added} onChange={setAdded} />}
              </Field>
            </div>
          </fieldset>
        )}
        {failure && (
          <p role="alert" className="font-medium text-serial">
            {failure}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          Save changes
        </Button>
      </form>
      {!field.retiredAt && (
        <section aria-labelledby="retire-title" className="border-t border-rule pt-6">
          <h2 id="retire-title" className="text-lead">
            Retire this field
          </h2>
          <p className="mt-2">
            Used by {listings} in {categories}. They keep their value.
          </p>
          <div className="mt-4">
            {retiringField ? (
              <Confirm
                question={`Retire ${field.label}? New forms will no longer ask for it.`}
                action="Retire field"
                pending={pending}
                onConfirm={() => {
                  setRetiringField(false);
                  run(() => retireField({ id: field.id }), () => router.push("/admin/fields"));
                }}
                onCancel={() => setRetiringField(false)}
              />
            ) : (
              <Button type="button" variant="secondary" disabled={pending} onClick={() => setRetiringField(true)}>
                Retire field
              </Button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
