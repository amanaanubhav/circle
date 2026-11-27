import Link from "next/link";
import { useEffect, useRef } from "react";

export function Published({ number }: { number: number }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div className="max-w-form">
      <h1 ref={heading} tabIndex={-1} className="text-title outline-none">
        Listing published. <span className="text-serial tabular-nums">No. {number}</span>
      </h1>
      <p className="mt-4">
        Buyers can see it now.{" "}
        <Link href={`/l/${number}`} className="text-ruling underline">
          View your listing
        </Link>
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
        <Link
          href="/sell"
          className="inline-flex h-12 items-center rounded bg-ruling px-5 font-medium text-paper hover:bg-ink md:h-10"
        >
          Sell another item
        </Link>
        <Link href="/account/listings" className="text-ruling underline">
          Your listings
        </Link>
      </div>
    </div>
  );
}
