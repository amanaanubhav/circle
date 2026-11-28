import Link from "next/link";
import type { ReactNode } from "react";
import { ageText } from "@/features/listing/listing-text";
import { ListingCard } from "@/features/listing/ListingCard";
import type { listActiveListings } from "@/server/listings";
import { LogoMark } from "@/ui/Logo";

type Item = Awaited<ReturnType<typeof listActiveListings>>["items"][number];

type Props = { items: Item[]; moreHref: string | null; empty: ReactNode };

export function ListingGrid({ items, moreHref, empty }: Props) {
  if (items.length === 0) {
    return (
      <div className="mt-8 flex max-w-xl items-center gap-5 rounded border border-rule p-6">
        <LogoMark quiet className="size-12" />
        <p>{empty}</p>
      </div>
    );
  }
  return (
    <>
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6">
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
              coverUrl={item.cover?.url}
            />
          </li>
        ))}
      </ul>
      {moreHref && (
        <div className="mt-10 flex justify-center">
          <Link
            href={moreHref}
            className="inline-flex h-12 items-center rounded border border-control px-6 font-medium text-ruling hover:bg-ledger md:h-10"
          >
            Show more
          </Link>
        </div>
      )}
    </>
  );
}
