"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { markSold, removeListing } from "@/server/listings/actions";
import { Button } from "@/ui/Button";

type Props = { number: number; title: string; active: boolean };

const destructive =
  "inline-flex h-12 items-center rounded px-1 font-medium text-serial underline enabled:hover:text-ink disabled:opacity-50 md:h-10";

export function ListingActions({ number, title, active }: Props) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const question = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (confirming) question.current?.focus();
  }, [confirming]);

  function run(action: typeof markSold, done: string) {
    startTransition(async () => {
      const result = await action(number);
      setMessage(result.ok ? "" : result.message);
      setConfirming(false);
      if (!result.ok) return;
      // The refresh takes this button away (and the whole row on remove), so focus and the news move to the page.
      document.getElementById("your-listings")?.focus();
      const status = document.getElementById("listing-status");
      if (status) status.textContent = done;
    });
  }

  return (
    <div className="mt-3 md:mt-0">
      {confirming ? (
        <div>
          <p ref={question} tabIndex={-1} className="font-medium outline-none">
            Remove this listing? Buyers will no longer see it.
          </p>
          <div className="mt-2 flex flex-wrap gap-4">
            <button type="button" className={destructive} disabled={pending} onClick={() => run(removeListing, `${title} was removed.`)}>
              Remove listing
            </button>
            <Button type="button" variant="quiet" disabled={pending} onClick={() => setConfirming(false)}>
              Keep it
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-4">
          {active && (
            <Button type="button" variant="secondary" disabled={pending} onClick={() => run(markSold, `${title} is marked as sold.`)}>
              Mark as sold<span className="sr-only">: {title}</span>
            </Button>
          )}
          <button type="button" className={destructive} disabled={pending} onClick={() => setConfirming(true)}>
            Remove<span className="sr-only">: {title}</span>
          </button>
        </div>
      )}
      {message && (
        <p role="alert" className="mt-2 text-serial">
          {message}
        </p>
      )}
    </div>
  );
}
