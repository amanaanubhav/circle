import Image from "next/image";
import { LogoMark } from "@/ui/Logo";

type Props = {
  photos: { url: string; thumbUrl: string; width: number; height: number }[];
  title: string;
  categoryName: string;
};

export function ListingPhotos({ photos, title, categoryName }: Props) {
  if (photos.length === 0) {
    return (
      <div className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded bg-ledger px-6 text-center">
        <LogoMark quiet className="size-14" />
        <p className="text-lead text-muted">{categoryName}</p>
        <p className="text-small text-muted">The seller has not added photos.</p>
      </div>
    );
  }

  return (
    <div>
      <ul
        className="flex snap-x snap-mandatory overflow-x-auto rounded bg-ledger [scrollbar-width:none] motion-safe:scroll-smooth"
        aria-label="Photos"
        tabIndex={photos.length > 1 ? 0 : undefined}
      >
        {photos.map((photo, i) => (
          <li key={photo.url} id={`photo-${i + 1}`} className="aspect-square w-full shrink-0 snap-start">
            <Image
              src={photo.url}
              width={photo.width}
              height={photo.height}
              alt={photos.length > 1 ? `${title}, photo ${i + 1} of ${photos.length}` : title}
              fetchPriority={i === 0 ? "high" : undefined}
              loading={i === 0 ? "eager" : "lazy"}
              sizes="(min-width: 75rem) 41rem, (min-width: 48rem) 42rem, 100vw"
              className="size-full object-contain"
            />
          </li>
        ))}
      </ul>
      {photos.length > 1 && (
        <ul className="-mx-1 mt-2 flex gap-2 overflow-x-auto p-1">
          {photos.map((photo, i) => (
            <li key={photo.url} className="shrink-0">
              <a
                href={`#photo-${i + 1}`}
                className="relative block size-16 overflow-hidden rounded border border-rule bg-ledger hover:border-control md:size-20"
              >
                <Image src={photo.thumbUrl} alt="" fill sizes="5rem" className="object-cover" />
                <span className="sr-only">
                  Show photo {i + 1} of {photos.length}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
