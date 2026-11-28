import Image from "next/image";
import Link from "next/link";
import { LogoMark } from "@/ui/Logo";

type Tile = { slug: string; name: string; listings: number; coverUrl: string | null };

export function CategoryTiles({ tiles }: { tiles: Tile[] }) {
  return (
    <section aria-labelledby="categories-title" className="mt-14">
      <h2 id="categories-title" className="text-title">
        Shop by category
      </h2>
      <ul className="mt-5 grid grid-cols-3 gap-x-3 gap-y-5 max-sm:-mx-4 max-sm:flex max-sm:snap-x max-sm:scroll-px-4 max-sm:overflow-x-auto max-sm:px-4 max-sm:py-1 max-sm:[scrollbar-width:none] sm:grid-cols-4 md:gap-x-4 lg:grid-cols-[repeat(auto-fill,minmax(9rem,1fr))]">
        {tiles.map((tile) => (
          <li key={tile.slug} className="max-sm:w-[28%] max-sm:shrink-0 max-sm:snap-start">
            <Link href={`/?category=${tile.slug}`} className="group block rounded-tile">
              <span className="relative flex aspect-square items-center justify-center overflow-hidden rounded-tile bg-ledger">
                {tile.coverUrl ? (
                  <Image
                    src={tile.coverUrl}
                    alt=""
                    fill
                    sizes="(min-width: 75rem) 10rem, (min-width: 40rem) 25vw, 33vw"
                    className="object-cover transition-transform duration-200 motion-safe:group-hover:scale-[1.02]"
                  />
                ) : (
                  <LogoMark quiet className="size-10 md:size-12" />
                )}
              </span>
              <span className="mt-2 block font-medium text-ink group-hover:underline">{tile.name}</span>
              <span className="block text-small text-muted tabular-nums">
                {tile.listings === 0 ? "No listings yet" : `${tile.listings} ${tile.listings === 1 ? "listing" : "listings"}`}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
