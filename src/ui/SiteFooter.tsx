import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./Logo";

const link = "inline-flex min-h-11 items-center text-small text-ruling hover:underline sm:min-h-8";

type Props = {
  categories: { slug: string; name: string }[];
  role: "seller" | "admin" | null;
  signOut: () => Promise<void>;
};

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-small font-semibold text-ink">{title}</h2>
      <ul className="mt-2">{children}</ul>
    </div>
  );
}

export function SiteFooter({ categories, role, signOut }: Props) {
  return (
    <footer className="mt-auto border-t border-rule bg-ledger">
      <div className="mx-auto max-w-content px-4 pt-10 pb-6 md:px-8">
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          <Column title="Categories">
            {categories.map((category) => (
              <li key={category.slug}>
                {/* The sell and admin specs look up each category name as an exact link name. */}
                <Link href={`/?category=${category.slug}`} className={link}>
                  {category.name}
                  <span className="sr-only"> for sale</span>
                </Link>
              </li>
            ))}
          </Column>
          <Column title="Selling">
            <li>
              <Link href="/sell" className={link}>
                Sell an item
              </Link>
            </li>
            <li>
              <Link href="/account/listings" className={link}>
                Your listings
              </Link>
            </li>
            {role !== null && (
              <li className="sm:hidden">
                <form action={signOut}>
                  <button type="submit" className={`cursor-pointer ${link}`}>
                    Sign out
                  </button>
                </form>
              </li>
            )}
          </Column>
          <Column title="About">
            <li>
              <Link href="/#how-selling-works" className={link}>
                How selling works
              </Link>
            </li>
            <li>
              <Link href="/#condition-grades" className={link}>
                Condition grades
              </Link>
            </li>
            <li>
              <Link href="/credits" className={link}>
                Photo credits
              </Link>
            </li>
            <li>
              <Link href="/privacy" className={link}>
                Privacy
              </Link>
            </li>
          </Column>
          {/* /admin is a 404 for anyone but an admin, so sellers get no column and visitors a way to sign in. */}
          {role === "admin" ? (
            <Column title="Admin">
              <li>
                <Link href="/admin" className={link}>
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/admin/fields" className={link}>
                  Field library
                </Link>
              </li>
            </Column>
          ) : role === null ? (
            <Column title="Admin">
              <li>
                <Link href="/sign-in?next=/admin" className={link}>
                  Admin sign in
                </Link>
              </li>
            </Column>
          ) : null}
        </nav>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-6">
          <Logo />
          <p className="text-small text-muted">Bengaluru. Demo data resets every night at 02:30 IST.</p>
        </div>
      </div>
    </footer>
  );
}
