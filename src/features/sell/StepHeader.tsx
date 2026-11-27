import Link from "next/link";
import type { Ref } from "react";
import { Button } from "@/ui/Button";
import type { Step } from "./draft";

export const stepTitles = { 1: "Item details", 2: "Price and pickup", 3: "Check and publish" } as const;

type Props = { step: Step; categoryName: string; heading: Ref<HTMLHeadingElement>; onBack: () => void };

export function StepHeader({ step, categoryName, heading, onBack }: Props) {
  return (
    <>
      <div className="flex min-h-12 items-center justify-between">
        {step > 1 ? (
          <Button variant="quiet" type="button" onClick={onBack}>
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
        {stepTitles[step]}
      </h1>
      <p className="mt-2">
        {categoryName}{" "}
        <Link href="/sell" className="text-ruling underline">
          Change<span className="sr-only"> category</span>
        </Link>
      </p>
    </>
  );
}
