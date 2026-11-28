import type { MetadataRoute } from "next";
import { activeCategories } from "@/server/catalog";
import { siteUrl } from "@/server/env";
import { listActiveListings } from "@/server/listings";

export const dynamic = "force-dynamic";

// Public pages only: admin, account, sell and sign-in pages stay out, as robots.txt asks.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = [];
  let cursor: string | undefined;
  do {
    const page = await listActiveListings({ cursor });
    listings.push(...page.items);
    cursor = page.nextCursor ?? undefined;
  } while (cursor && listings.length < 5000);

  return [
    { url: `${siteUrl}/`, changeFrequency: "daily" },
    ...(await activeCategories()).map((category) => ({ url: `${siteUrl}/?category=${category.slug}` })),
    ...listings.map((listing) => ({ url: `${siteUrl}/l/${listing.number}`, lastModified: listing.createdAt })),
    { url: `${siteUrl}/credits` },
    { url: `${siteUrl}/privacy` },
  ];
}
