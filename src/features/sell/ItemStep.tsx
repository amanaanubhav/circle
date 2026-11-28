import type { CompiledSchema, RawInput } from "@/engine";
import { conditions } from "@/features/listing/conditions";
import { SchemaForm } from "@/features/schema-form/SchemaForm";
import { MAX_BUYER_NOTE } from "@/lib/limits";
import { Field } from "@/ui/Field";
import { Textarea } from "@/ui/Textarea";
import type { Common, CommonErrors, CommonKey } from "./common";

type Props = {
  schema: CompiledSchema;
  raw: Record<string, RawInput>;
  errors: Record<string, string>;
  onChange: (key: string, raw: RawInput) => void;
  onBlur: (key: string) => void;
  common: Common;
  commonErrors: CommonErrors;
  onCommonChange: (key: CommonKey, value: string) => void;
  onCommonBlur: (key: CommonKey) => void;
};

export function ItemStep({ schema, raw, errors, onChange, onBlur, common, commonErrors, onCommonChange, onCommonBlur }: Props) {
  return (
    <div className="space-y-10">
      <SchemaForm schema={schema} raw={raw} errors={errors} onChange={onChange} onBlur={onBlur} />
      <section className="space-y-6">
        <h2 className="text-lead">Condition and notes</h2>
        <div
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) onCommonBlur("condition");
          }}
        >
          <Field id="common-condition" label="Overall condition" requirement="required" error={commonErrors.condition} group>
            {() => (
              <div className="space-y-1">
                {conditions.map((grade, index) => (
                  <label key={grade.value} className="flex min-h-11 gap-3 py-2">
                    <input
                      type="radio"
                      id={index === 0 ? "common-condition" : undefined}
                      name="condition"
                      value={grade.value}
                      checked={common.condition === grade.value}
                      onChange={() => onCommonChange("condition", grade.value)}
                      className="mt-0.5 size-5 shrink-0"
                    />
                    <span>
                      <span className="block">{grade.label}</span>
                      <span className="block text-small text-muted">{grade.meaning}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </Field>
        </div>
        <Field
          id="common-buyerNote"
          label="Anything a buyer should know?"
          requirement="optional"
          help="For example, a small scratch near the charging port."
          error={commonErrors.buyerNote}
        >
          {(control) => (
            <Textarea
              {...control}
              rows={3}
              limit={MAX_BUYER_NOTE}
              value={common.buyerNote}
              onChange={(value) => onCommonChange("buyerNote", value)}
              onBlur={() => onCommonBlur("buyerNote")}
            />
          )}
        </Field>
      </section>
    </div>
  );
}
