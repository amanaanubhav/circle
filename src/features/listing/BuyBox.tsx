import Link from "next/link";
import { formatInr, formatValue, type CompiledField } from "@/engine";
import { indiaDate } from "@/lib/today";
import type { getListing } from "@/server/listings";
import { conditionOf } from "./conditions";
import { ageText, savingText } from "./listing-text";

type Props = {
  listing: NonNullable<Awaited<ReturnType<typeof getListing>>>;
  highlights: CompiledField[];
};

export function BuyBox({ listing, highlights }: Props) {
  const condition = conditionOf(listing.condition);
  const saving = savingText(listing.pricePaise, listing.originalPricePaise);

  return (
    <div className="rounded border border-rule p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <p className="rounded border border-rule px-1.5 py-0.5 text-small font-medium">{condition.label}</p>
        <p className="font-semibold text-serial tabular-nums">No. {listing.number}</p>
      </div>
      <p className="mt-2 text-small text-muted">{condition.meaning}</p>
      <h1 className="mt-4 text-title break-words">{listing.title}</h1>
      <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1 tabular-nums">
        <span className="text-price">{formatInr(listing.pricePaise)}</span>
        {listing.originalPricePaise ? (
          <s className="text-muted">
            <span className="sr-only">Original price </span>
            {formatInr(listing.originalPricePaise)}
          </s>
        ) : null}
        {saving && <span className="font-medium text-passed">{saving}</span>}
      </p>
      <div className="mt-4 space-y-1">
        <p className="flex items-center gap-2">
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-control">
            <path fill="currentColor" d="M8 1a5 5 0 0 0-5 5c0 3.6 5 9 5 9s5-5.4 5-9a5 5 0 0 0-5-5Zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4Z" />
          </svg>
          {listing.locality}, {listing.city}
        </p>
        <p className="text-small text-muted">
          Listed {ageText(listing.createdAt)}, on{" "}
          <time dateTime={listing.createdAt.toISOString()}>{indiaDate.format(listing.createdAt)}</time>
        </p>
      </div>
      {listing.buyerNote && (
        <div className="mt-5 rounded bg-ledger p-4">
          <h2 className="text-small font-medium">From the seller</h2>
          <p className="mt-1 whitespace-pre-line break-words">{listing.buyerNote}</p>
        </div>
      )}
      {highlights.length > 0 && (
        <div className="mt-5 border-t border-rule pt-5">
          <h2 className="sr-only">Highlights</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            {highlights.map((field) => (
              <div key={field.key}>
                <dt className="text-small text-muted">{field.label}</dt>
                <dd className="font-medium break-words tabular-nums">{formatValue(field, listing.attributes[field.key])}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      <Link
        href={`/sell/${listing.categorySlug}`}
        className="mt-6 flex h-12 items-center justify-center rounded border border-control font-medium text-ruling hover:bg-ledger md:h-10"
      >
        Sell something similar
      </Link>
      <p className="mt-5 border-t border-rule pt-5 text-small text-muted">
        Never scan a QR code to receive money. Pay only after you have seen the item.
      </p>
    </div>
  );
}
