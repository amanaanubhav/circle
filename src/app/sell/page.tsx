import type { Metadata } from "next";
import Link from "next/link";
import { activeCategories } from "@/server/catalog";

export const metadata: Metadata = { title: "Sell an item" };

export default async function SellPage() {
  const categories = await activeCategories();
  const groups = Map.groupBy(categories, (category) => category.group ?? "");

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <h1 className="text-title">Sell an item</h1>
      <p className="mt-2 text-muted">Choose the category that fits your item best.</p>
      {categories.length === 0 && <p className="mt-8">There are no categories to sell in yet.</p>}
      <div className="mt-8 max-w-form space-y-10">
        {[...groups].map(([group, items]) => (
          <section key={group}>
            {group && <h2 className="text-lead">{group}</h2>}
            <ul className="mt-2 border-t border-rule">
              {items.map((category) => (
                <li key={category.slug} className="border-b border-rule">
                  <Link href={`/sell/${category.slug}`} className="flex min-h-12 items-center text-ruling hover:underline">
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
