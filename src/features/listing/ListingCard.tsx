import Image from "next/image";
import Link from "next/link";
import { formatInr } from "@/engine";
import { LogoMark } from "@/ui/Logo";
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

function savingPercent(pricePaise: number, originalPricePaise?: number | null) {
  if (!originalPricePaise || originalPricePaise <= pricePaise) return null;
  const percent = Math.round(((originalPricePaise - pricePaise) / originalPricePaise) * 100);
  return percent > 0 ? percent : null;
}

export function ListingCard(props: Props) {
  const { href, title, pricePaise, originalPricePaise, condition, highlights, place, age, categoryName, coverUrl } = props;
  const saving = savingPercent(pricePaise, originalPricePaise);
  const body = (
    <>
      <div className="relative aspect-square overflow-hidden bg-ledger">
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt=""
            fill
            sizes="(min-width: 75rem) 18rem, (min-width: 48rem) 33vw, 50vw"
            className="object-cover transition-transform duration-200 motion-safe:group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-3 text-center">
            <LogoMark quiet className="size-12" />
            <span className="text-small text-muted">{categoryName}</span>
          </div>
        )}
        <span className="absolute top-2 left-2 rounded border border-rule bg-paper px-1.5 py-0.5 text-meta font-medium text-ink">
          {conditionOf(condition).label}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h3 className="line-clamp-2 text-body font-medium group-hover:underline">{title}</h3>
        {highlights.length > 0 && <p className="mt-0.5 truncate text-small text-muted">{highlights.join(", ")}</p>}
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2 tabular-nums">
          <span className="text-lead">{formatInr(pricePaise)}</span>
          {originalPricePaise ? (
            <s className="text-small text-muted">
              <span className="sr-only">Original price </span>
              {formatInr(originalPricePaise)}
            </s>
          ) : null}
          {saving !== null && <span className="text-small font-medium text-passed">Save {saving}%</span>}
        </p>
        <p className="mt-1 truncate text-meta text-muted">{age ? `${place} · ${age}` : place}</p>
      </div>
    </>
  );
  const frame = "flex h-full flex-col overflow-hidden rounded border border-rule bg-paper";

  return href ? (
    <Link href={href} className={`group ${frame} hover:border-control`}>
      {body}
    </Link>
  ) : (
    <div className={frame}>{body}</div>
  );
}
