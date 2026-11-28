import type { ComponentProps } from "react";
import { formatValue } from "@/engine";
import type { CompiledField, Value } from "@/engine";
import { conditions } from "@/features/listing/conditions";
import type { ListingCard } from "@/features/listing/ListingCard";
import { rupees } from "@/lib/check-common";
import { CITY, type Common } from "./common";

type CardProps = ComponentProps<typeof ListingCard>;

export function draftCard(
  fields: CompiledField[],
  values: Record<string, Value>,
  visible: Set<string>,
  common: Common,
  categoryName: string,
): CardProps | null {
  const price = rupees(common.priceRupees);
  const condition = conditions.find((grade) => grade.value === common.condition)?.value;
  if (price === undefined || !condition) return null;
  const original = rupees(common.originalPriceRupees);
  return {
    title: common.title.trim() || categoryName,
    pricePaise: price * 100,
    originalPricePaise: original !== undefined && original > price ? original * 100 : null,
    condition,
    highlights: fields
      .filter((field) => field.highlight && visible.has(field.key) && values[field.key] !== undefined)
      .map((field) => formatValue(field, values[field.key])),
    place: common.locality.trim() || CITY,
    categoryName,
  };
}
