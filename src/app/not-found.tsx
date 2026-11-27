import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-content px-4 py-12 md:px-8">
      <h1 className="text-title">Page not found</h1>
      <p className="mt-3 max-w-form text-muted">
        The link may be wrong, or the item may have been sold or taken down.
      </p>
      <Link href="/" className="mt-6 inline-block text-ruling underline hover:text-ink">
        See what is for sale
      </Link>
    </main>
  );
}
