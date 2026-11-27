import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-rule">
      <div className="mx-auto max-w-content px-4 py-6 md:px-8">
        <Link href="/admin" className="text-small text-muted underline hover:text-ink">
          Admin
        </Link>
      </div>
    </footer>
  );
}
