import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { completeness } from "@/features/schema-form/completeness";
import { useSchemaForm } from "@/features/schema-form/use-schema-form";
import type { publishedSchema } from "@/server/catalog";
import { Button } from "@/ui/Button";
import { ErrorSummary } from "@/ui/ErrorSummary";
import { checkCommon, itemKeys, priceKeys, type CommonErrors, type CommonKey } from "./common";
import { DraftPanel } from "./DraftPanel";
import { draftCard } from "./draft-card";
import { writeDraft, type Draft, type Step } from "./draft";
import { ItemStep } from "./ItemStep";
import { PriceStep } from "./PriceStep";

export type SellSchema = NonNullable<Awaited<ReturnType<typeof publishedSchema>>>;

type Problem = { id: string; message: string };

const titles = { 1: "Item details", 2: "Price and pickup", 3: "Check and publish" } as const;

type Props = { schema: SellSchema; initial: Draft; changed: boolean };

export function Flow({ schema, initial, changed }: Props) {
  const { category, versionId, fields } = schema;
  const compiled = useMemo(() => ({ fields }), [fields]);
  const form = useSchemaForm(compiled, initial.attributes);
  const [common, setCommon] = useState(initial.common);
  const [commonErrors, setCommonErrors] = useState<CommonErrors>({});
  const [step, setStep] = useState<Step>(initial.step);
  const [summary, setSummary] = useState<{ attempt: number; problems: Problem[] }>({ attempt: 0, problems: [] });
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    writeDraft(category.slug, { ...initial, versionId, attributes: form.raw, common, step, savedAt: Date.now() });
  }, [category.slug, initial, versionId, form.raw, common, step]);

  useEffect(() => {
    document.title = `${summary.problems.length > 0 ? "Error: " : ""}${titles[step]}: ${category.name}`;
  }, [summary.problems.length, step, category.name]);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    heading.current?.focus();
  }, [step]);

  function go(next: Step) {
    moved.current = true;
    setSummary((current) => ({ ...current, problems: [] }));
    setStep(next);
  }

  function changeCommon(key: CommonKey, value: string) {
    const next = { ...common, [key]: value };
    setCommon(next);
    if (key in commonErrors) recheckCommon(key, next);
  }

  function recheckCommon(key: CommonKey, values = common) {
    const message = checkCommon(values)[key];
    setCommonErrors((current) => {
      const next = { ...current };
      if (message) next[key] = message;
      else delete next[key];
      return next;
    });
  }

  function checkStep(target: 1 | 2): Problem[] {
    const keys = target === 1 ? itemKeys : priceKeys;
    const all = checkCommon(common);
    setCommonErrors((current) => {
      const next = { ...current };
      for (const key of keys) {
        if (all[key]) next[key] = all[key];
        else delete next[key];
      }
      return next;
    });
    const found = keys.flatMap((key) => {
      const message = all[key];
      return message ? [{ id: `common-${key}`, message }] : [];
    });
    return [...(target === 1 ? form.validateAll() : []), ...found];
  }

  function next() {
    if (step === 3) return;
    const problems = checkStep(step);
    if (problems.length > 0) setSummary((current) => ({ attempt: current.attempt + 1, problems }));
    else go((step + 1) as Step);
  }

  const status = completeness(compiled, form.values);
  const card = draftCard(fields, form.values, form.visible, common, category.name);

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,37.5rem)_20rem] lg:justify-between lg:gap-12">
      <div>
        <div className="flex min-h-12 items-center justify-between">
          {step > 1 ? (
            <Button variant="quiet" type="button" onClick={() => go((step - 1) as Step)}>
              Back
            </Button>
          ) : (
            <span />
          )}
          <Link href="/" className="text-ruling underline">
            Save and exit
          </Link>
        </div>
        <p className="mt-4 text-muted">Step {step} of 3</p>
        <h1 ref={heading} tabIndex={-1} className="text-title outline-none">
          {titles[step]}
        </h1>
        <p className="mt-2">
          {category.name}{" "}
          <Link href="/sell" className="text-ruling underline">
            Change<span className="sr-only"> category</span>
          </Link>
        </p>
        {changed && (
          <p role="status" className="mt-6 border-l-2 border-ruling pl-4">
            This form has changed since you started. Check the highlighted answers.
          </p>
        )}
        {summary.problems.length > 0 && (
          <div className="mt-6">
            <ErrorSummary key={summary.attempt} errors={summary.problems} />
          </div>
        )}
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            next();
          }}
          className="mt-8"
        >
          {step === 1 && (
            <ItemStep
              schema={compiled}
              raw={form.raw}
              errors={form.errors}
              onChange={form.onChange}
              onBlur={form.onBlur}
              common={common}
              commonErrors={commonErrors}
              onCommonChange={changeCommon}
              onCommonBlur={(key) => recheckCommon(key)}
            />
          )}
          {step === 2 && (
            <PriceStep common={common} errors={commonErrors} onChange={changeCommon} onBlur={(key) => recheckCommon(key)} />
          )}
          {step < 3 && (
            <div className="mt-10">
              <Button type="submit">
                Continue
              </Button>
            </div>
          )}
        </form>
      </div>
      <div className="hidden lg:block">
        <DraftPanel card={card} {...status} />
      </div>
    </div>
  );
}
