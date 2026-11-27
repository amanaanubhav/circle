"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { createCategory } from "@/server/admin/actions";
import { Button } from "@/ui/Button";
import { ErrorSummary } from "@/ui/ErrorSummary";
import { Field } from "@/ui/Field";
import { Select } from "@/ui/Select";
import { TextInput } from "@/ui/TextInput";

type Props = { sources: { id: number; name: string }[] };

export function NewCategoryForm({ sources }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState("");
  const [groupLabel, setGroupLabel] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [nameError, setNameError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const missing = name.trim() ? "" : "Enter the name";
    setNameError(missing);
    setFailure("");
    setAttempt((n) => n + 1);
    if (missing) return;
    startTransition(async () => {
      const result = await createCategory({
        name,
        groupLabel: groupLabel.trim() || null,
        copyFrom: copyFrom ? Number(copyFrom) : null,
      });
      if (result.ok) router.push(`/admin/categories/${result.data.id}`);
      else setFailure(result.message);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-form space-y-6">
      {nameError && <ErrorSummary key={attempt} errors={[{ id: "category-name", message: nameError }]} />}
      <Field id="category-name" label="Name" requirement="required" help="For example, Mobile phones" error={nameError}>
        {(control) => <TextInput {...control} value={name} onChange={setName} maxLength={60} autoComplete="off" />}
      </Field>
      <Field
        id="category-group"
        label="Group label"
        requirement="optional"
        help="Categories with the same group label are listed together, for example Electronics"
      >
        {(control) => <TextInput {...control} value={groupLabel} onChange={setGroupLabel} maxLength={40} />}
      </Field>
      {sources.length > 0 && (
        <Field
          id="category-copy"
          label="Start from an existing category"
          requirement="optional"
          help="Copies its fields once. Later changes to either category stay separate."
        >
          {(control) => (
            <Select
              {...control}
              value={copyFrom}
              onChange={setCopyFrom}
              options={sources.map((source) => ({ value: String(source.id), label: source.name }))}
            />
          )}
        </Field>
      )}
      {failure && (
        <p role="alert" className="font-medium text-serial">
          {failure}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        Create category
      </Button>
    </form>
  );
}
