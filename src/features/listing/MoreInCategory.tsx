import Link from "next/link";
import type { listActiveListings } from "@/server/listings";
import { ageText } from "./listing-text";
import { ListingCard } from "./ListingCard";

type Props = {
  slug: string;
  name: string;
  items: Awaited<ReturnType<typeof listActiveListings>>["items"];
};

export function MoreInCategory({ slug, name, items }: Props) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="more-in-category" className="mt-16 border-t border-rule pt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="more-in-category" className="text-title">
          More in {name}
        </h2>
        <Link href={`/?category=${slug}`} className="font-medium text-ruling hover:underline">
          See all<span className="sr-only"> in {name}</span>
        </Link>
      </div>
      <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-4 md:gap-x-6">
        {items.map((item) => (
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
    </section>
  );
}
