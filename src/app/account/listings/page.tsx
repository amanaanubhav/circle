import type { Metadata } from "next";
import Link from "next/link";
import { formatInr } from "@/engine";
import { ListingActions } from "@/features/account/ListingActions";
import { requireUser } from "@/server/auth/current-user";
import { yourListings } from "@/server/listings";

export const metadata: Metadata = { title: "Your listings" };

const listedOn = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

export default async function YourListingsPage() {
  await requireUser("/account/listings");
  const listings = await yourListings();

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8">
      <h1 id="your-listings" tabIndex={-1} className="text-title outline-none">
        Your listings
      </h1>
      <p id="listing-status" role="status" className="sr-only" />
      {listings.length === 0 ? (
        <p className="mt-6">
          You have not listed anything yet.{" "}
          <Link href="/sell" className="text-ruling underline">
            Sell an item
          </Link>
        </p>
      ) : (
        <ul className="mt-6 max-w-3xl border-t border-rule">
          {listings.map((listing) => {
            const active = listing.status === "active";
            return (
              <li key={listing.number} className="gap-6 border-b border-rule py-4 md:flex md:items-start md:justify-between">
                <div className="min-w-0">
                  {active ? (
                    <Link href={`/l/${listing.number}`} className="font-medium break-words text-ruling underline">
                      {listing.title}
                    </Link>
                  ) : (
                    <p className="font-medium break-words">{listing.title}</p>
                  )}
                  <p className="text-lead tabular-nums">{formatInr(listing.pricePaise)}</p>
                  <p className="text-meta text-muted">
                    No. {listing.number}. Listed {listedOn.format(listing.createdAt)}.
                  </p>
                  <p className={`mt-1 text-small font-medium ${active ? "text-passed" : "text-muted"}`}>{active ? "Live" : "Sold"}</p>
                </div>
                <ListingActions number={listing.number} title={listing.title} active={active} />
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
