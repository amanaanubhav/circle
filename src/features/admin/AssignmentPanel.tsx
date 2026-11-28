import { useState } from "react";
import type { Requirement } from "@/engine";
import { Button } from "@/ui/Button";
import { CheckboxGroup } from "@/ui/CheckboxGroup";
import { Field } from "@/ui/Field";
import { RadioGroup } from "@/ui/RadioGroup";
import { TextInput } from "@/ui/TextInput";
import { rowErrors, type EditorRow } from "./draft-rows";
import { RuleBuilder } from "./RuleBuilder";
import { typeLabels } from "./type-labels";

type Props = {
  row: EditorRow;
  earlier: EditorRow[];
  groups: string[];
  onChange: (patch: Partial<EditorRow>) => void;
  onRemove: () => string | undefined;
};

const requirements = [
  { value: "required", label: "Required" },
  { value: "recommended", label: "Recommended" },
  { value: "optional", label: "Optional" },
];

export function AssignmentPanel({ row, earlier, groups, onChange, onRemove }: Props) {
  const [refusal, setRefusal] = useState("");
  const options = (row.config.options ?? []).filter((o) => !o.retired);
  const allowed = row.allowedOptions ?? options.map((o) => o.value);
  const errors = rowErrors(row);

  return (
    <section aria-labelledby="panel-title" className="space-y-6">
      <div>
        <h2 id="panel-title" className="text-lead">
          {row.label}
        </h2>
        <p className="text-small text-muted">{typeLabels[row.type]}</p>
      </div>
      <Field
        id="panel-group"
        label="Group"
        requirement="required"
        help="Fields with the same group are shown together"
        error={errors.group}
      >
        {(control) => (
          <>
            <TextInput {...control} list="panel-groups" maxLength={40} value={row.group} onChange={(group) => onChange({ group })} />
            <datalist id="panel-groups">
              {groups.map((group) => (
                <option key={group} value={group} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <Field id="panel-requirement" label="Importance" requirement="required" group>
        {({ id }) => (
          <RadioGroup
            id={id}
            options={requirements}
            value={row.requirement}
            onChange={(value) => onChange({ requirement: value as Requirement })}
          />
        )}
      </Field>
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="checkbox"
          checked={row.highlight}
          onChange={(event) => onChange({ highlight: event.target.checked })}
          className="size-5 shrink-0"
        />
        Show as a highlight on the listing
      </label>
      {options.length > 0 && (
        <Field id="panel-options" label="Options offered in this category" requirement="required" error={errors.options} group>
          {({ id }) => (
            <CheckboxGroup
              id={id}
              options={options}
              value={allowed}
              onChange={(next) => onChange({ allowedOptions: next.length === options.length ? null : next })}
            />
          )}
        </Field>
      )}
      <RuleBuilder sources={earlier} value={row.showWhen} onChange={(showWhen) => onChange({ showWhen })} />
      <div className="border-t border-rule pt-4">
        <Button type="button" variant="quiet" onClick={() => setRefusal(onRemove() ?? "")}>
          Remove from this category
        </Button>
        {refusal && (
          <p role="alert" className="mt-2 font-medium text-serial">
            {refusal}
          </p>
        )}
      </div>
    </section>
  );
}
