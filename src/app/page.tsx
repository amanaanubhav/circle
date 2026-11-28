import Link from "next/link";
import { notFound } from "next/navigation";
import { ageText } from "@/features/listing/listing-text";
import { ListingCard } from "@/features/listing/ListingCard";
import { activeCategories } from "@/server/catalog";
import { listActiveListings } from "@/server/listings";

type Category = { slug: string; name: string };

function CategoryLinks({ categories, current }: { categories: Category[]; current?: string }) {
  const links = [{ slug: undefined, name: "All" }, ...categories];
  return (
    <nav aria-label="Categories">
      <ul className="flex flex-wrap gap-x-5 gap-y-1">
        {links.map((category) => {
          const active = category.slug === current;
          return (
            <li key={category.slug ?? ""}>
              <Link
                href={category.slug ? `/?category=${category.slug}` : "/"}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center ${active ? "font-medium text-ink underline" : "text-ruling hover:underline"}`}
              >
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const slug = first(params.category);
  const cursor = first(params.cursor);
  const [categories, page] = await Promise.all([
    activeCategories(),
    listActiveListings({ category: slug, cursor }),
  ]);
  const current = slug ? categories.find((c) => c.slug === slug) : undefined;
  if (slug && !current) notFound();

  const more = new URLSearchParams(slug ? { category: slug } : {});
  if (page.nextCursor) more.set("cursor", page.nextCursor);

  return (
    <main className="mx-auto w-full max-w-content px-4 py-6 md:px-8">
      <h1 className="sr-only">{current ? current.name : "Things for sale in Bengaluru"}</h1>
      <CategoryLinks categories={categories} current={slug} />
      <h2 className="sr-only">Listings</h2>
      {page.items.length === 0 ? (
        <p className="mt-10">
          {current ? `Nothing listed in ${current.name} yet.` : "Nothing listed yet."}{" "}
          <Link href={current ? `/sell/${current.slug}` : "/sell"} className="text-ruling underline hover:text-ink">
            Sell an item
          </Link>
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {page.items.map((item) => (
            <li key={item.number}>
              <ListingCard
                href={`/l/${item.number}`}
                title={item.title}
                pricePaise={item.pricePaise}
                originalPricePaise={item.originalPricePaise}
                condition={item.condition}
                highlights={item.highlights}
                place={item.locality}
                age={ageText(item.createdAt)}
                categoryName={item.categoryName}
                coverUrl={item.cover?.url}
              />
            </li>
          ))}
        </ul>
      )}
      {page.nextCursor && (
        <Link
          href={`/?${more}`}
          className="mt-10 inline-flex h-12 items-center rounded border border-control px-5 font-medium text-ruling hover:bg-ledger md:h-10"
        >
          Show more
        </Link>
      )}
    </main>
  );
}
