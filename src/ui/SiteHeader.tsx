import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex h-14 max-w-content items-center justify-between px-4 md:px-8">
        <Link href="/" className="text-lead">
          Circle
        </Link>
        <Link href="/sell" className="py-3 font-medium text-ruling hover:underline">
          Sell an item
        </Link>
      </div>
    </header>
  );
}
