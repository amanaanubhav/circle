import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { categoryTiles } from "@/server/catalog";
import { LogoMark } from "@/ui/Logo";

export const metadata: Metadata = { title: "Sell an item" };

type Tile = Awaited<ReturnType<typeof categoryTiles>>[number];

const steps = [
  { title: "Choose a category", text: "Pick the one your item belongs to." },
  { title: "Answer its questions", text: "A phone asks for storage, a bed for its size. Then add a title, price and locality." },
  {
    title: "Check and publish",
    text: (
      <>
        Your listing goes live with its own number, like{" "}
        <span className="font-semibold text-serial tabular-nums">No. 418203</span>.
      </>
    ),
  },
];

function CategoryCard({ tile }: { tile: Tile }) {
  return (
    <div className="group relative overflow-hidden rounded border border-rule hover:border-control has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ruling">
      <div className="relative aspect-[4/3] overflow-hidden bg-ledger">
        {tile.coverUrl ? (
          <Image
            src={tile.coverUrl}
            alt=""
            fill
            sizes="(min-width: 40rem) 11rem, 50vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.02]"
          />
        ) : (
          <LogoMark quiet className="absolute inset-0 m-auto size-10" />
        )}
      </div>
      <div className="p-3">
        <Link
          href={`/sell/${tile.slug}`}
          className="font-medium break-words text-ink outline-none group-hover:underline after:absolute after:inset-0"
        >
          {tile.name}
        </Link>
        <p className="text-meta text-muted">
          {tile.listings === 0 ? "No listings yet" : `${tile.listings} ${tile.listings === 1 ? "listing" : "listings"}`}
        </p>
      </div>
    </div>
  );
}

export default async function SellPage() {
  const tiles = await categoryTiles();
  const groups = Map.groupBy(tiles, (tile) => tile.group ?? "");

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8 md:py-10">
      <h1 className="text-title md:text-display">Sell an item</h1>
      <p className="mt-2 max-w-form text-muted">
        Choose the category that fits your item best. Each one asks its own questions, so buyers see the details they look for.
      </p>
      <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-12">
        {tiles.length === 0 ? (
          <p>There are no categories to sell in yet.</p>
        ) : (
          // Groups and cards share one gap and cards one width, so columns line up across groups.
          <div className="flex flex-wrap gap-x-4 gap-y-8">
            {[...groups].map(([group, items]) => (
              <section key={group} className="max-w-full">
                {group && <h2 className="text-small font-semibold text-muted [contain:inline-size]">{group}</h2>}
                <ul className="mt-2 flex flex-wrap gap-4">
                  {items.map((tile) => (
                    <li key={tile.slug} className="w-[calc(50vw-1.5rem)] sm:w-44">
                      <CategoryCard tile={tile} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        <section aria-labelledby="how-it-works" className="mt-12 rounded bg-ledger p-6 lg:sticky lg:top-24 lg:mt-0">
          <h2 id="how-it-works" className="text-lead">
            How it works
          </h2>
          <ol className="mt-4 space-y-5">
            {steps.map((step, index) => (
              <li key={step.title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded border border-ruling bg-paper text-small font-semibold text-ruling tabular-nums"
                >
                  {index + 1}
                </span>
                <div>
                  <p className="font-medium">{step.title}</p>
                  <p className="text-small text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 border-t border-rule pt-4 text-small text-muted">
            You can fill in the form first and sign in when you publish.
          </p>
        </section>
      </div>
    </main>
  );
}
