import Link from "next/link";
import { Logo } from "./Logo";

const item = "inline-flex min-h-11 items-center text-small font-medium text-ruling hover:underline md:text-body";
const wide = "max-sm:hidden";

type Props = { role: "seller" | "admin" | null; signOut: () => Promise<void> };

function Pin() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 shrink-0 fill-control">
      <path d="M8 1a5 5 0 0 0-5 5c0 3.6 5 9 5 9s5-5.4 5-9a5 5 0 0 0-5-5Zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z" />
    </svg>
  );
}

export function SiteHeader({ role, signOut }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper">
      <div className="mx-auto flex h-16 max-w-content items-center gap-x-3 px-4 md:gap-x-6 md:px-8">
        <Link href="/" className="rounded">
          <Logo />
        </Link>
        <p className="flex items-center gap-1 text-small text-muted max-md:hidden">
          <Pin />
          Bengaluru
        </p>
        <nav aria-label="Account" className="ml-auto flex items-center gap-x-3 md:gap-x-5">
          <Link
            href="/sell"
            className="inline-flex h-10 items-center rounded bg-ruling px-3 text-small font-medium text-paper hover:bg-ink md:px-4 md:text-body"
          >
            Sell an item
          </Link>
          {role === null ? (
            <Link href="/sign-in" className={item}>
              Sign in
            </Link>
          ) : (
            <>
              <Link href="/account/listings" className={item}>
                Your listings
              </Link>
              {role === "admin" && (
                <Link href="/admin" className={`${item} ${wide}`}>
                  Admin
                </Link>
              )}
              <form action={signOut} className={wide}>
                <button type="submit" className={`cursor-pointer ${item}`}>
                  Sign out
                </button>
              </form>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
