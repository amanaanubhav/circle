import Image from "next/image";
import Link from "next/link";
import { formatInr } from "@/engine";
import { conditionOf, type ConditionGrade } from "./conditions";

type Props = {
  href?: string;
  title: string;
  pricePaise: number;
  originalPricePaise?: number | null;
  condition: ConditionGrade;
  highlights: string[];
  place: string;
  age?: string;
  categoryName: string;
  coverUrl?: string | null;
};

export function ListingCard(props: Props) {
  const { href, title, pricePaise, originalPricePaise, condition, highlights, place, age, categoryName, coverUrl } = props;
  const body = (
    <>
      <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded bg-ledger">
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt=""
            fill
            sizes="(min-width: 75rem) 18rem, (min-width: 48rem) 33vw, 50vw"
            className="object-contain"
          />
        ) : (
          <span className="px-3 text-center text-lead text-muted">{categoryName}</span>
        )}
      </div>
      <p className="mt-3 text-small font-medium text-muted">{conditionOf(condition).label}</p>
      <h3 className="line-clamp-2 text-body font-medium group-hover:underline">{title}</h3>
      {highlights.length > 0 && <p className="truncate text-small text-muted">{highlights.join(", ")}</p>}
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular-nums">
        <span className="text-lead">{formatInr(pricePaise)}</span>
        {originalPricePaise ? (
          <s className="text-small text-muted">
            <span className="sr-only">Original price </span>
            {formatInr(originalPricePaise)}
          </s>
        ) : null}
      </p>
      <p className="mt-1 text-meta text-muted">{age ? `${place}, ${age}` : place}</p>
    </>
  );

  return href ? (
    <Link href={href} className="group block">
      {body}
    </Link>
  ) : (
    <div>{body}</div>
  );
}
