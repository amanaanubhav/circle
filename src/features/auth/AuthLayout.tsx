import Image from "next/image";
import type { ReactNode } from "react";
import { LogoMark } from "@/ui/Logo";

const lines: ReactNode[] = [
  "Browsing needs no account. You need one only to sell.",
  "Each category asks its own questions, so listings answer what buyers ask.",
  <>
    Every listing gets its own number, like <span className="font-semibold text-serial tabular-nums">No. 418203</span>.
  </>,
];

function Mosaic({ photos }: { photos: string[] }) {
  const columns = ["grid-cols-1", "grid-cols-2", "grid-cols-3"][photos.length - 1];
  return (
    <ul className={`grid aspect-[4/3] grid-rows-2 gap-2 ${columns}`}>
      {photos.map((url, index) => (
        <li
          key={url}
          className={`relative overflow-hidden rounded border border-rule bg-paper ${photos.length < 3 ? "row-span-2" : index === 0 ? "col-span-2 row-span-2" : ""}`}
        >
          <Image src={url} alt="" fill sizes="22rem" className="object-cover" />
        </li>
      ))}
    </ul>
  );
}

type Props = { covers: (string | null)[]; children: ReactNode };

export function AuthLayout({ covers, children }: Props) {
  const photos = covers.filter((url) => url !== null).slice(0, 3);

  return (
    <main className="mx-auto w-full max-w-content px-4 py-8 md:px-8 lg:py-12">
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
        <div className="max-w-md lg:pt-8">{children}</div>
        <div className="rounded-tile bg-ledger p-8 max-lg:hidden">
          {photos.length > 0 ? <Mosaic photos={photos} /> : <LogoMark quiet className="size-16" />}
          <p className="mt-8 text-title">Pre-owned things from people in Bengaluru.</p>
          <ul className="mt-5 space-y-3">
            {lines.map((line, index) => (
              <li key={index} className="flex gap-3">
                <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="mt-1 size-4 shrink-0 fill-ruling">
                  <path d="M6.5 10.6 3.4 7.5 2.3 8.6l4.2 4.2 7.2-7.2-1.1-1.1z" />
                </svg>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </main>
  );
}
