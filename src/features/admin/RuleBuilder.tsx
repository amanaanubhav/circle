import { fieldTypes, type Condition, type DraftField, type Operator, type Rule, type Value } from "@/engine";
import { Button } from "@/ui/Button";
import { CheckboxGroup } from "@/ui/CheckboxGroup";
import { DateInput } from "@/ui/DateInput";
import { Select } from "@/ui/Select";
import { TextInput } from "@/ui/TextInput";
import { operatorLabels } from "./draft-rows";

type Props = { sources: DraftField[]; value: Condition | null; onChange: (value: Condition | null) => void };

const yesNo = [
  { value: "true", label: "Yes" },
  { value: "false", label: "No" },
];

const matches = [
  { value: "all", label: "all of these are true" },
  { value: "any", label: "any of these is true" },
];

function liveOptions(source: DraftField) {
  return (source.config.options ?? []).filter(
    (o) => !o.retired && (source.allowedOptions === null || source.allowedOptions.includes(o.value)),
  );
}

function startValue(source: DraftField, op: Operator): Value | undefined {
  const first = liveOptions(source)[0]?.value;
  if (op === "answered" || op === "at_least" || op === "at_most") return undefined;
  if (source.type === "boolean") return true;
  if (op === "is_any_of") return first === undefined ? [] : [first];
  return first;
}

function ValueInput({ source, rule, id, onChange }: {
  source: DraftField;
  rule: Rule;
  id: string;
  onChange: (value: Value | undefined) => void;
}) {
  if (rule.op === "answered") return null;
  if (source.type === "boolean") {
    return (
      <Select
        id={id}
        aria-label="Value"
        value={String(rule.value ?? "")}
        onChange={(v) => onChange(v === "" ? undefined : v === "true")}
        options={yesNo}
      />
    );
  }
  if (rule.op === "is_any_of") {
    const chosen = Array.isArray(rule.value) ? rule.value : [];
    return <CheckboxGroup id={id} value={chosen} onChange={onChange} options={liveOptions(source)} />;
  }
  if (source.type === "date") {
    return (
      <DateInput
        id={id}
        aria-label="Date"
        value={typeof rule.value === "string" ? rule.value : ""}
        onChange={(v) => onChange(v || undefined)}
      />
    );
  }
  if (source.type === "number") {
    const text = rule.value === undefined ? "" : String(rule.value);
    return (
      <TextInput
        id={id}
        aria-label="Number"
        inputMode="decimal"
        value={text}
        onChange={(v) => onChange(v.trim() === "" ? undefined : Number.isFinite(Number(v)) ? Number(v) : v)}
      />
    );
  }
  return (
    <Select
      id={id}
      aria-label="Value"
      value={String(rule.value ?? "")}
      onChange={(v) => onChange(v || undefined)}
      options={liveOptions(source)}
    />
  );
}

export function RuleBuilder({ sources, value, onChange }: Props) {
  const rules = value?.rules ?? [];
  const match = value?.match ?? "all";
  const setRules = (next: Rule[]) => onChange(next.length > 0 ? { match, rules: next } : null);
  const fieldOptions = sources.map((source) => ({ value: source.key, label: source.label }));

  function update(index: number, rule: Rule) {
    setRules(rules.map((current, i) => (i === index ? rule : current)));
  }

  function pick(index: number, key: string) {
    const source = sources.find((s) => s.key === key);
    if (!source) return;
    const op = fieldTypes[source.type].operators[0];
    update(index, { field: key, op, value: startValue(source, op) });
  }

  function add() {
    const source = sources[sources.length - 1];
    const op = fieldTypes[source.type].operators[0];
    setRules([...rules, { field: source.key, op, value: startValue(source, op) }]);
  }

  if (sources.length === 0) {
    return <p className="text-small text-muted">A rule can only use fields placed above this one.</p>;
  }

  return (
    <fieldset className="space-y-4">
      <legend className="text-label">Show this field when</legend>
      {rules.length === 0 && <p className="text-small text-muted">Always shown.</p>}
      {rules.length > 1 && (
        <Select
          aria-label="Match"
          value={match}
          onChange={(v) => onChange({ match: v === "any" ? "any" : "all", rules })}
          options={matches}
        />
      )}
      {rules.map((rule, index) => {
        const source = sources.find((s) => s.key === rule.field);
        const operators: Operator[] = source ? fieldTypes[source.type].operators : [];
        return (
          <fieldset key={index} className="space-y-2 border-l-2 border-rule pl-3">
            <legend className="sr-only">Condition {index + 1}</legend>
            <Select aria-label="Field" value={source ? rule.field : ""} onChange={(key) => pick(index, key)} options={fieldOptions} />
            {source && (
              <>
                <Select
                  aria-label="Comparison"
                  value={rule.op}
                  onChange={(op) => {
                    const next = operators.find((o) => o === op);
                    if (next) update(index, { field: rule.field, op: next, value: startValue(source, next) });
                  }}
                  options={operators.map((op) => ({ value: op, label: operatorLabels[op] }))}
                />
                <ValueInput
                  source={source}
                  rule={rule}
                  id={`rule-${index}-value`}
                  onChange={(v) => update(index, { field: rule.field, op: rule.op, ...(v === undefined ? {} : { value: v }) })}
                />
              </>
            )}
            <Button type="button" variant="quiet" onClick={() => setRules(rules.filter((_, i) => i !== index))}>
              Remove condition<span className="sr-only"> {index + 1}</span>
            </Button>
          </fieldset>
        );
      })}
      <Button type="button" variant="secondary" onClick={add}>
        Add condition
      </Button>
    </fieldset>
  );
}
