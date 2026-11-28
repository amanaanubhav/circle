import "server-only";
import { and, asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { categories, categoryVersions, listingImages, listings } from "@/server/db/schema";

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function activeCategories() {
  return db
    .select({ slug: categories.slug, name: categories.name, group: categories.groupLabel })
    .from(categories)
    .where(eq(categories.status, "active"))
    .orderBy(asc(categories.position), asc(categories.id));
}

// Each active category with its live listing count and the first photo of its newest listing that has one.
export async function categoryTiles() {
  const rows = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      group: categories.groupLabel,
      listings: count(listings.id),
    })
    .from(categories)
    .leftJoin(listings, and(eq(listings.categoryId, categories.id), eq(listings.status, "active")))
    .where(eq(categories.status, "active"))
    .groupBy(categories.id)
    .orderBy(asc(categories.position), asc(categories.id));
  const covers = await db
    .selectDistinctOn([listings.categoryId], { categoryId: listings.categoryId, url: listingImages.thumbUrl })
    .from(listingImages)
    .innerJoin(listings, eq(listings.id, listingImages.listingId))
    .where(eq(listings.status, "active"))
    .orderBy(listings.categoryId, desc(listings.id), asc(listingImages.position));
  const coverOf = new Map(covers.map((cover) => [cover.categoryId, cover.url]));
  return rows.map(({ id, ...tile }) => ({ ...tile, coverUrl: coverOf.get(id) ?? null }));
}

export async function latestVersion(categoryId: number, executor: Pick<typeof db, "select"> = db) {
  const [row] = await executor
    .select({ id: categoryVersions.id, version: categoryVersions.version, schema: categoryVersions.schema })
    .from(categoryVersions)
    .innerJoin(categories, eq(categories.id, categoryVersions.categoryId))
    .where(and(eq(categoryVersions.categoryId, categoryId), eq(categories.status, "active")))
    .orderBy(desc(categoryVersions.version))
    .limit(1);
  return row ?? null;
}

export async function publishedSchema(slug: string) {
  const [category] = await db
    .select({
      id: categories.id,
      slug: categories.slug,
      name: categories.name,
      titlePattern: categories.titlePattern,
    })
    .from(categories)
    .where(and(eq(categories.slug, slug), eq(categories.status, "active")));
  if (!category) return null;
  const version = await latestVersion(category.id);
  if (!version) return null;
  const { titlePattern, ...rest } = category;
  return {
    versionId: version.id,
    version: version.version,
    category: rest,
    titlePattern,
    fields: version.schema.fields,
  };
}
