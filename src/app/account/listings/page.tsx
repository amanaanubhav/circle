import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { formatInr } from "@/engine";
import { ListingActions } from "@/features/account/ListingActions";
import { indiaDate } from "@/lib/today";
import { yourListings } from "@/server/listings";

export const metadata: Metadata = { title: "Your listings" };

export default async function YourListingsPage() {
  const listings = await yourListings();
  const live = listings.filter((listing) => listing.status === "active").length;

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <div className="flex max-w-4xl flex-wrap items-end justify-between gap-4 border-b border-rule pb-6">
        <div>
          <h1 id="your-listings" tabIndex={-1} className="text-title outline-none">
            Your listings
          </h1>
          {listings.length > 0 && (
            <p className="mt-1 text-muted">
              {listings.length} {listings.length === 1 ? "listing" : "listings"}, {live} live
            </p>
          )}
        </div>
        <Link
          href="/sell"
          className="inline-flex h-12 items-center rounded bg-ruling px-5 font-medium text-paper transition-colors duration-150 hover:bg-ink md:h-10"
        >
          Sell an item
        </Link>
      </div>
      <p id="listing-status" role="status" className="sr-only" />
      {listings.length === 0 ? (
        <div className="mt-8 flex max-w-xl items-center gap-5 rounded border border-rule p-6">
          <Image src="/icon.svg" alt="" width={48} height={48} className="shrink-0" />
          <div>
            <p className="font-medium">You have not listed anything yet.</p>
            <p className="mt-1 text-muted">Pick a category, answer its questions, and your listing goes live with its own number.</p>
          </div>
        </div>
      ) : (
        <ul className="max-w-4xl">
          {listings.map((listing) => {
            const active = listing.status === "active";
            return (
              <li key={listing.number} className="flex gap-4 border-b border-rule py-5 md:gap-6">
                <div className={`relative size-20 shrink-0 overflow-hidden rounded bg-ledger md:size-24 ${active ? "" : "opacity-60"}`}>
                  {listing.cover ? (
                    <Image src={listing.cover.url} alt="" fill sizes="6rem" className="object-cover" />
                  ) : (
                    <Image src="/icon.svg" alt="" width={32} height={32} className="absolute inset-0 m-auto" />
                  )}
                </div>
                <div className="min-w-0 flex-1 gap-6 md:flex md:items-center md:justify-between">
                  <div className="min-w-0">
                    <p
                      className={`inline-block rounded border px-1.5 text-meta font-medium ${active ? "border-passed text-passed" : "border-rule text-muted"}`}
                    >
                      {active ? "Live" : "Sold"}
                    </p>
                    {active ? (
                      <Link href={`/l/${listing.number}`} className="mt-1 block font-medium break-words text-ruling hover:underline">
                        {listing.title}
                      </Link>
                    ) : (
                      <p className="mt-1 font-medium break-words">{listing.title}</p>
                    )}
                    <p className="text-lead tabular-nums">{formatInr(listing.pricePaise)}</p>
                    <p className="text-meta text-muted">
                      <span className="font-medium text-serial tabular-nums">No. {listing.number}</span>. Listed{" "}
                      {indiaDate.format(listing.createdAt)}.
                    </p>
                  </div>
                  <ListingActions number={listing.number} title={listing.title} active={active} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
