import Link from "next/link";

const item = "py-3 font-medium text-ruling hover:underline";

type Props = { role: "seller" | "admin" | null; signOut: () => Promise<void> };

export function SiteHeader({ role, signOut }: Props) {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex min-h-14 max-w-content flex-wrap items-center justify-between gap-x-6 px-4 md:px-8">
        <Link href="/" className="text-lead">
          Circle
        </Link>
        <nav className="flex flex-wrap items-center gap-x-5">
          <Link href="/sell" className={item}>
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
                <Link href="/admin" className={item}>
                  Admin
                </Link>
              )}
              <form action={signOut}>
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
