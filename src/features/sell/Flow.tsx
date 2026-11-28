import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { validate } from "@/engine";
import type { RawInput } from "@/engine";
import { completeness } from "@/features/schema-form/completeness";
import { useSchemaForm } from "@/features/schema-form/use-schema-form";
import { checkCommon } from "@/lib/check-common";
import { todayInIndia } from "@/lib/today";
import type { publishedSchema } from "@/server/catalog";
import { ErrorSummary } from "@/ui/ErrorSummary";
import { Button } from "@/ui/Button";
import { CheckStep } from "./CheckStep";
import { commonPayload, itemKeys, priceKeys, splitServerErrors, type CommonErrors, type CommonKey } from "./common";
import { DraftPanel } from "./DraftPanel";
import { draftCard } from "./draft-card";
import { clearDraft, writeDraft, type Draft, type Step } from "./draft";
import { ItemStep } from "./ItemStep";
import { PriceStep } from "./PriceStep";
import { publishListing } from "./publish";
import { Published } from "./Published";
import { StepHeader, stepTitles } from "./StepHeader";

export type SellSchema = NonNullable<Awaited<ReturnType<typeof publishedSchema>>>;

type Problem = { id: string; message: string };

type Props = {
  schema: SellSchema;
  initial: Draft;
  changed: boolean;
  onSchemaChanged: (schema: SellSchema, draft: Draft) => void;
};

export function Flow({ schema, initial, changed, onSchemaChanged }: Props) {
  const { category, versionId, fields } = schema;
  const router = useRouter();
  const compiled = useMemo(() => ({ fields }), [fields]);
  const form = useSchemaForm(compiled, initial.attributes);
  const [common, setCommon] = useState(initial.common);
  const [commonErrors, setCommonErrors] = useState<CommonErrors>({});
  const [serverErrors, setServerErrors] = useState<Record<string, string>>({});
  const [step, setStep] = useState<Step>(initial.step);
  const [summary, setSummary] = useState<{ attempt: number; problems: Problem[] }>({ attempt: 0, problems: [] });
  const [notice, setNotice] = useState(changed ? "This form has changed since you started. Check the highlighted answers." : "");
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const draft = useMemo(() => ({ ...initial, versionId, attributes: form.raw, common, step }), [initial, versionId, form.raw, common, step]);

  useEffect(() => {
    if (published === null) writeDraft(category.slug, draft);
  }, [category.slug, draft, published]);

  // This runs after the summary's own effect and sets the whole title, so it adds the Error: prefix itself.
  useEffect(() => {
    const title = published === null ? `${stepTitles[step]}: ${category.name}` : "Listing published";
    document.title = summary.problems.length > 0 ? `Error: ${title}` : title;
  }, [summary.problems.length, step, category.name, published]);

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

  function showProblems(at: Step, problems: Problem[]) {
    setStep(at);
    setSummary((current) => ({ attempt: current.attempt + 1, problems }));
  }

  function changeAttribute(key: string, raw: RawInput) {
    form.onChange(key, raw);
    if (key in serverErrors) {
      setServerErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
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
    const found = keys.flatMap((key) => {
      const message = all[key];
      return message ? [{ id: `common-${key}`, message }] : [];
    });
    setCommonErrors((current) => {
      const next = { ...current };
      for (const key of keys) {
        if (all[key]) next[key] = all[key];
        else delete next[key];
      }
      return next;
    });
    return [...(target === 1 ? form.validateAll() : []), ...found];
  }

  async function publish() {
    for (const target of [1, 2] as const) {
      const problems = checkStep(target);
      if (problems.length > 0) return showProblems(target, problems);
    }
    setPublishing(true);
    setNotice("");
    const attributes = Object.fromEntries(Object.entries(form.values).filter(([key]) => form.visible.has(key)));
    const body = { categoryId: category.id, versionId, clientKey: initial.clientKey, common: commonPayload(common), attributes };
    const result = await publishListing(body, category.slug);
    setPublishing(false);
    switch (result.kind) {
      case "published":
        clearDraft(category.slug);
        return setPublished(result.number);
      case "sign-in":
        return router.push(`/sign-in?next=${encodeURIComponent(`/sell/${category.slug}?resume=1`)}`);
      case "changed":
        return onSchemaChanged(result.schema, draft);
      case "invalid": {
        const split = splitServerErrors(result.fields, form.visible);
        setServerErrors(split.attributes);
        setCommonErrors((current) => ({ ...current, ...split.common }));
        setNotice(split.unplaced.join(". "));
        return showProblems(split.step, [
          ...Object.entries(split.attributes).map(([key, message]) => ({ id: `f-${key}`, message })),
          ...Object.entries(split.common).map(([key, message]) => ({ id: `common-${key}`, message })),
        ]);
      }
      case "failed":
        return setNotice(result.message);
    }
  }

  if (published !== null) return <Published number={published} />;

  const attributeErrors = {
    ...Object.fromEntries(Object.entries(serverErrors).filter(([key]) => form.visible.has(key))),
    ...form.errors,
  };
  const status = completeness(compiled, form.values);
  const card = draftCard(fields, form.values, form.visible, common, category.name);
  const live = step === 3 ? validate(compiled, form.values, todayInIndia()) : null;

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,37.5rem)_20rem] lg:justify-between lg:gap-12">
      <div>
        <StepHeader step={step} categoryName={category.name} heading={heading} onBack={() => go((step - 1) as Step)} />
        {notice && (
          <p role="alert" className="mt-6 border-l-2 border-ruling pl-4">
            {notice}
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
            if (step === 3) {
              publish();
              return;
            }
            const problems = checkStep(step);
            if (problems.length > 0) showProblems(step, problems);
            else go((step + 1) as Step);
          }}
          className="mt-8"
        >
          {step === 1 && (
            <ItemStep
              schema={compiled}
              raw={form.raw}
              errors={attributeErrors}
              onChange={changeAttribute}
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
          {step === 3 && live && (
            <CheckStep
              fields={fields}
              visible={form.visible}
              values={form.values}
              common={common}
              errors={{
                attributes: { ...(live.ok ? {} : live.errors), ...attributeErrors },
                common: { ...commonErrors, ...checkCommon(common) },
              }}
              card={card}
              publishing={publishing}
              onChange={go}
            />
          )}
          {step < 3 && (
            <div className="mt-10">
              <Button type="submit">Continue</Button>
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
