import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { formatInr, formatValue } from "@/engine";
import { conditionOf } from "@/features/listing/conditions";
import { answeredFields } from "@/features/listing/details";
import { ageText, savingText } from "@/features/listing/listing-text";
import { ListingDetails } from "@/features/listing/ListingDetails";
import { ListingPhotos } from "@/features/listing/ListingPhotos";
import { getListing, LISTING_NUMBER } from "@/server/listings";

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
  const condition = conditionOf(listing.condition);
  const saving = savingText(listing.pricePaise, listing.originalPricePaise);

  return (
    <main className="mx-auto w-full max-w-content px-4 py-6 md:px-8">
      <div className="lg:grid lg:grid-cols-[7fr_5fr] lg:items-start lg:gap-12">
        <ListingPhotos photos={listing.images} title={listing.title} categoryName={listing.categoryName} />
        <div className="mt-6 lg:sticky lg:top-6 lg:mt-0">
          <h1 className="text-title">{listing.title}</h1>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-3 tabular-nums">
            <span className="text-price">{formatInr(listing.pricePaise)}</span>
            {listing.originalPricePaise ? (
              <s className="text-muted">
                <span className="sr-only">Original price </span>
                {formatInr(listing.originalPricePaise)}
              </s>
            ) : null}
            {saving && <span className="font-medium">{saving}</span>}
          </p>
          <div className="mt-6">
            <p className="text-lead">{condition.label}</p>
            <p className="text-muted">{condition.meaning}</p>
            {listing.buyerNote && <p className="mt-2 whitespace-pre-line">{listing.buyerNote}</p>}
          </div>
          {highlights.length > 0 && (
            <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3">
              {highlights.map((field) => (
                <div key={field.key}>
                  <dt className="text-small text-muted">{field.label}</dt>
                  <dd className="font-medium tabular-nums">{formatValue(field, listing.attributes[field.key])}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
      <div className="mt-10 max-w-form space-y-10">
        {listing.description && <p className="whitespace-pre-line">{listing.description}</p>}
        {fields.length > 0 && <ListingDetails fields={fields} values={listing.attributes} />}
        <div>
          <p>
            {listing.locality}, {listing.city}. Listed {ageText(listing.createdAt)}.
          </p>
          <p className="mt-1 font-semibold text-serial tabular-nums">No. {listing.number}</p>
          <p className="mt-6 border-t border-rule pt-6 text-muted">
            Never scan a QR code to receive money. Pay only after you have seen the item.
          </p>
        </div>
      </div>
    </main>
  );
}
