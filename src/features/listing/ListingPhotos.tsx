import Image from "next/image";

type Props = {
  photos: { url: string; width: number; height: number }[];
  title: string;
  categoryName: string;
};

export function ListingPhotos({ photos, title, categoryName }: Props) {
  if (photos.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded bg-ledger">
        <span className="px-4 text-center text-title text-muted">{categoryName}</span>
      </div>
    );
  }

  return (
    <ul
      className="flex snap-x snap-mandatory gap-3 overflow-x-auto"
      aria-label="Photos"
      tabIndex={photos.length > 1 ? 0 : undefined}
    >
      {photos.map((photo, i) => (
        <li key={photo.url} className="aspect-square w-full shrink-0 snap-start overflow-hidden rounded bg-ledger">
          <Image
            src={photo.url}
            width={photo.width}
            height={photo.height}
            alt={photos.length > 1 ? `${title}, photo ${i + 1} of ${photos.length}` : title}
            fetchPriority={i === 0 ? "high" : undefined}
            loading={i === 0 ? "eager" : "lazy"}
            sizes="(min-width: 75rem) 41rem, 100vw"
            className="size-full object-contain"
          />
        </li>
      ))}
    </ul>
  );
}
