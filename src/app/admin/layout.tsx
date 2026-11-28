import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/auth/current-user";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <nav aria-label="Admin" className="mb-8 flex gap-6">
        <Link href="/admin" className="py-3 text-ruling underline hover:text-ink">
          Categories
        </Link>
        <Link href="/admin/fields" className="py-3 text-ruling underline hover:text-ink">
          Field library
        </Link>
      </nav>
      {children}
    </main>
  );
}
