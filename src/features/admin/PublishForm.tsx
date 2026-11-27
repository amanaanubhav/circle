"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { publish } from "@/server/admin/actions";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { TextInput } from "@/ui/TextInput";

type Props = { categoryId: number; checksum: string; nextVersion: number; blocked: boolean };

export function PublishForm({ categoryId, checksum, nextVersion, blocked }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [note, setNote] = useState("");
  const [failure, setFailure] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFailure("");
    startTransition(async () => {
      const result = await publish({
        categoryId,
        expectedChecksum: checksum,
        note: note.trim() || `Version ${nextVersion}`,
      });
      if (result.ok) router.push(`/admin/categories/${categoryId}/history`);
      else setFailure(result.message);
    });
  }

  return (
    <form onSubmit={submit} className="max-w-form space-y-6 border-t border-rule pt-6">
      <Field id="publish-note" label="Note" requirement="optional" help="Say what changed, for the version history">
        {(control) => <TextInput {...control} value={note} onChange={setNote} maxLength={200} autoComplete="off" />}
      </Field>
      {failure && (
        <div role="alert" className="space-y-2">
          <p className="font-medium text-serial">{failure}</p>
          <Button
            type="button"
            variant="quiet"
            onClick={() => {
              setFailure("");
              router.refresh();
            }}
          >
            Review again
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={blocked || pending} aria-describedby={blocked ? "publish-blocked" : undefined}>
          Publish version {nextVersion}
        </Button>
        {blocked && (
          <p id="publish-blocked" className="text-small text-muted">
            Fix everything under Blocked first.
          </p>
        )}
      </div>
    </form>
  );
}
