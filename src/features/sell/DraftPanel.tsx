import type { ComponentProps } from "react";
import { ListingCard } from "@/features/listing/ListingCard";

type Props = {
  card: ComponentProps<typeof ListingCard> | null;
  answered: number;
  total: number;
  missingRecommended: string[];
};

export function DraftPanel({ card, answered, total, missingRecommended }: Props) {
  return (
    <aside aria-labelledby="draft-panel-title" className="sticky top-24 rounded bg-ledger p-6">
      <h2 id="draft-panel-title" className="text-lead">
        Your listing so far
      </h2>
      <div className="mt-4">
        {card ? (
          <ListingCard {...card} />
        ) : (
          <p className="text-small text-muted">Your card appears here once it has a price and an overall condition.</p>
        )}
      </div>
      {total > 0 && (
        <p className="mt-6 text-small">
          {answered} of {total} details added
        </p>
      )}
      {missingRecommended.length > 0 && (
        <p className="mt-1 text-small text-muted">Recommended, not yet added: {missingRecommended.join(", ")}</p>
      )}
    </aside>
  );
}
