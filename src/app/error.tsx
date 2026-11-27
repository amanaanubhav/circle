"use client";

import Link from "next/link";
import { Button } from "@/ui/Button";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <main className="mx-auto w-full max-w-content px-4 py-12 md:px-8">
      <h1 className="text-title">Something went wrong</h1>
      <p className="mt-3 max-w-form text-muted">The page could not be loaded. Try again, or go back to the homepage.</p>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button type="button" onClick={retry}>
          Try again
        </Button>
        <Link href="/" className="text-ruling underline hover:text-ink">
          Go to the homepage
        </Link>
      </div>
      {digest && <p className="mt-8 text-meta text-muted">Reference {digest}</p>}
    </main>
  );
}
