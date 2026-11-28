import { formatInr } from "@/engine";
import { todayInIndia } from "@/lib/today";

const DAY_MS = 86_400_000;

export function ageText(createdAt: Date, now = new Date()): string {
  const days = Math.round((Date.parse(todayInIndia(now)) - Date.parse(todayInIndia(createdAt))) / DAY_MS);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

export function savingText(pricePaise: number, originalPricePaise: number | null): string | null {
  if (!originalPricePaise || originalPricePaise <= pricePaise) return null;
  return `Save ${formatInr(originalPricePaise - pricePaise)}`;
}
