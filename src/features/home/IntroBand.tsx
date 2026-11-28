import Image from "next/image";
import Link from "next/link";
import { formatInr } from "@/engine";

type Photo = { number: number; title: string; pricePaise: number; url: string };

type Props = { photos: Photo[]; listings: number; categories: number };

const cells = [
  ["col-span-3 row-span-2"],
  ["row-span-2", "row-span-2"],
  ["col-span-2 row-span-2", "", ""],
];

function Mosaic({ photos }: { photos: Photo[] }) {
  const layout = cells[photos.length - 1];
  return (
    <ul className={`grid aspect-[4/3] gap-2 ${photos.length === 2 ? "grid-cols-2" : "grid-cols-3"} grid-rows-2`}>
      {photos.map((photo, index) => (
        <li key={photo.number} className={layout[index]}>
          <Link
            href={`/l/${photo.number}`}
            className="group relative block size-full overflow-hidden rounded-tile bg-paper"
          >
            <Image
              src={photo.url}
              alt={photo.title}
              fill
              sizes="(min-width: 75rem) 24rem, 33vw"
              className="object-cover transition-transform duration-200 motion-safe:group-hover:scale-[1.02]"
            />
            <span className="absolute bottom-2 left-2 rounded border border-rule bg-paper px-1.5 py-0.5 text-small font-semibold text-ink tabular-nums">
              {formatInr(photo.pricePaise)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function IntroBand({ photos, listings, categories }: Props) {
  return (
    <section
      aria-labelledby="intro-title"
      className="grid items-center gap-8 rounded-tile bg-ledger p-6 md:grid-cols-[1fr_minmax(0,26rem)] md:p-10 lg:gap-16"
    >
      <div className="max-w-xl">
        <h1 id="intro-title" className="text-title md:text-display">
          Second-hand things, sold by people in Bengaluru
        </h1>
        <p className="mt-4 text-body text-muted md:text-lead md:font-normal">
          Every listing answers the same questions for its category and carries one of five condition grades, so you
          can compare a phone in Koramangala with one in Hebbal on storage, battery and wear.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="#listings"
            className="inline-flex h-12 items-center rounded bg-ruling px-5 font-medium text-paper hover:bg-ink md:h-10"
          >
            Browse listings
          </Link>
          <Link
            href="/sell"
            className="inline-flex h-12 items-center rounded border border-control bg-paper px-5 font-medium text-ruling hover:border-ruling md:h-10"
          >
            Sell an item
          </Link>
        </div>
        <p className="mt-6 text-small text-muted tabular-nums">
          {listings} {listings === 1 ? "listing" : "listings"} live across {categories}{" "}
          {categories === 1 ? "category" : "categories"}
        </p>
      </div>
      {photos.length > 0 && (
        <div className="max-md:hidden">
          <Mosaic photos={photos} />
        </div>
      )}
    </section>
  );
}
