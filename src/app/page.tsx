import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryBar, CategoryLinks } from "@/features/home/CategoryLinks";
import { CategoryTiles } from "@/features/home/CategoryTiles";
import { ConditionGrades } from "@/features/home/ConditionGrades";
import { HowSelling } from "@/features/home/HowSelling";
import { IntroBand } from "@/features/home/IntroBand";
import { ListingGrid } from "@/features/home/ListingGrid";
import { categoryTiles } from "@/server/catalog";
import { listActiveListings } from "@/server/listings";

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function plural(n: number) {
  return `${n} ${n === 1 ? "listing" : "listings"}`;
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const slug = first(params.category);
  const cursor = first(params.cursor);
  const [tiles, page] = await Promise.all([categoryTiles(), listActiveListings({ category: slug, cursor })]);
  const current = slug ? tiles.find((c) => c.slug === slug) : undefined;
  if (slug && !current) notFound();

  const more = new URLSearchParams(slug ? { category: slug } : {});
  if (page.nextCursor) more.set("cursor", page.nextCursor);
  const moreHref = page.nextCursor ? `/?${more}` : null;
  const total = tiles.reduce((sum, tile) => sum + tile.listings, 0);
  const empty = (
    <>
      {current ? `Nothing listed in ${current.name} yet.` : "Nothing listed yet."}{" "}
      <Link href={current ? `/sell/${current.slug}` : "/sell"} className="text-ruling underline hover:text-ink">
        Sell an item
      </Link>
    </>
  );

  if (slug || cursor) {
    return (
      <>
        <CategoryBar categories={tiles} current={slug} />
        <main className="mx-auto w-full max-w-content px-4 pt-8 pb-16 md:px-8">
          <h1 className="text-title md:text-display">{current ? current.name : "All listings"}</h1>
          <p className="mt-1 text-muted tabular-nums">
            {plural(current ? current.listings : total)} in Bengaluru
          </p>
          <h2 className="sr-only">Listings</h2>
          <ListingGrid items={page.items} moreHref={moreHref} empty={empty} />
        </main>
      </>
    );
  }

  const photos = page.items
    .flatMap(({ number, title, pricePaise, cover }) => (cover ? [{ number, title, pricePaise, url: cover.url }] : []))
    .slice(0, 3);

  return (
    <>
      <CategoryBar categories={tiles} />
      <main className="mx-auto w-full max-w-content px-4 pt-6 pb-16 md:px-8 md:pt-8">
        <IntroBand photos={photos} listings={total} categories={tiles.length} />
        <CategoryTiles tiles={tiles} />
        <section id="listings" aria-labelledby="listings-title" className="mt-16">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6">
            <h2 id="listings-title" className="text-title">
              Fresh listings
            </h2>
            <p className="text-small text-muted">Newest first</p>
          </div>
          <div className="mt-3 border-b border-rule">
            <CategoryLinks categories={tiles} label="Filter listings" />
          </div>
          <ListingGrid items={page.items} moreHref={moreHref} empty={empty} />
        </section>
        <HowSelling />
        <ConditionGrades />
      </main>
    </>
  );
}
