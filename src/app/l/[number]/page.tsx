import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BuyBox } from "@/features/listing/BuyBox";
import { answeredFields } from "@/features/listing/details";
import { ListingDetails } from "@/features/listing/ListingDetails";
import { ListingPhotos } from "@/features/listing/ListingPhotos";
import { MoreInCategory } from "@/features/listing/MoreInCategory";
import { getListing, listActiveListings, LISTING_NUMBER } from "@/server/listings";

const activeListing = cache(async (param: string) => {
  if (!LISTING_NUMBER.test(param)) notFound();
  const listing = await getListing(Number(param));
  if (!listing) notFound();
  return listing;
});

export async function generateMetadata({ params }: PageProps<"/l/[number]">): Promise<Metadata> {
  const listing = await activeListing((await params).number);
  return { title: listing.title };
}

export default async function ListingPage({ params }: PageProps<"/l/[number]">) {
  const listing = await activeListing((await params).number);
  const fields = answeredFields(listing.schema, listing.attributes);
  const highlights = fields.filter((field) => field.highlight).slice(0, 4);
  const related = await listActiveListings({ category: listing.categorySlug });
  const crumbs = [
    { href: "/", label: "Home" },
    { href: `/?category=${listing.categorySlug}`, label: listing.categoryName },
  ];

  return (
    <main className="mx-auto w-full max-w-content px-4 pt-4 pb-16 md:px-8 md:pt-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-x-2 text-small text-muted">
          {crumbs.map((crumb) => (
            <li key={crumb.href} className="flex items-center gap-x-2">
              <Link href={crumb.href} className="inline-flex min-h-8 items-center text-ruling hover:underline">
                {crumb.label}
              </Link>
              <span aria-hidden="true">/</span>
            </li>
          ))}
          <li aria-current="page" className="max-w-full min-w-0 truncate">
            {listing.title}
          </li>
        </ol>
      </nav>
      <div className="mt-3 lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-12">
        <div className="max-w-2xl lg:max-w-none">
          <ListingPhotos photos={listing.images} title={listing.title} categoryName={listing.categoryName} />
        </div>
        <div className="mt-6 max-w-2xl lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:max-w-none lg:self-start">
          <BuyBox listing={listing} highlights={highlights} />
        </div>
        <div className="mt-12 max-w-2xl space-y-12 lg:col-start-1 lg:max-w-none">
          {listing.description && (
            <section aria-labelledby="description">
              <h2 id="description" className="text-title">
                Description
              </h2>
              <p className="mt-3 whitespace-pre-line break-words">{listing.description}</p>
            </section>
          )}
          {fields.length > 0 && <ListingDetails fields={fields} values={listing.attributes} />}
        </div>
      </div>
      <MoreInCategory
        slug={listing.categorySlug}
        name={listing.categoryName}
        items={related.items.filter((item) => item.number !== listing.number).slice(0, 4)}
      />
    </main>
  );
}
