"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/ui/Button";
import { carryOver, clearDraft, newDraft, readDraft, type Draft } from "./draft";
import { Flow, type SellSchema } from "./Flow";

type Session = { schema: SellSchema; draft: Draft; changed: boolean };

const savedOn = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const noSubscription = () => () => {};

function start(schema: SellSchema): Session {
  return { schema, draft: newDraft(schema.versionId, schema.fields, Date.now()), changed: false };
}

function reopen(draft: Draft, schema: SellSchema): Session {
  if (draft.versionId === schema.versionId) return { schema, draft, changed: false };
  const carried = { ...draft, versionId: schema.versionId, attributes: carryOver(draft.attributes, schema.fields), step: 3 as const };
  return { schema, draft: carried, changed: true };
}

// The draft lives in localStorage, so nothing is rendered until the browser has hydrated.
export function SellFlow({ schema, resume }: { schema: SellSchema; resume: boolean }) {
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  return hydrated ? <SellSession schema={schema} resume={resume} /> : null;
}

function SellSession({ schema, resume }: { schema: SellSchema; resume: boolean }) {
  const slug = schema.category.slug;
  const [stored] = useState(() => readDraft(slug, Date.now()));
  const [session, setSession] = useState(() => (!stored ? start(schema) : resume ? reopen(stored, schema) : null));

  if (!session && stored) {
    return (
      <div className="max-w-form">
        <h1 className="text-title">You have a listing in progress</h1>
        <p className="mt-2">
          You started selling in {schema.category.name} on {savedOn.format(stored.savedAt)}.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button type="button" onClick={() => setSession(reopen(stored, schema))}>
            Resume
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              clearDraft(slug);
              setSession(start(schema));
            }}
          >
            Start again
          </Button>
        </div>
      </div>
    );
  }

  return (
    session && (
      <Flow
        key={session.schema.versionId}
        schema={session.schema}
        initial={session.draft}
        changed={session.changed}
        onSchemaChanged={(next, draft) => setSession(reopen(draft, next))}
      />
    )
  );
}
