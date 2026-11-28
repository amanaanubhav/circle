import "server-only";
import { and, asc, desc, eq, inArray, lt, ne, type SQL } from "drizzle-orm";
import { formatHighlight, visibleFields, type CompiledSchema, type Value } from "@/engine";
import { requireUser } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { categories, categoryVersions, listingImages, listings } from "@/server/db/schema";

const PAGE_SIZE = 24;
export const CURSOR = /^[1-9][0-9]{0,14}$/;
export const LISTING_NUMBER = /^[1-9][0-9]{5}$/;

function highlights(schema: CompiledSchema, attributes: Record<string, Value>): string[] {
  const visible = visibleFields(schema, attributes);
  return schema.fields
    .filter((field) => field.highlight && visible.has(field.key) && attributes[field.key] !== undefined)
    .flatMap((field) => formatHighlight(field, attributes[field.key]) ?? []);
}

async function covers(listingIds: number[]) {
  const rows = await db
    .selectDistinctOn([listingImages.listingId], {
      listingId: listingImages.listingId,
      url: listingImages.thumbUrl,
      width: listingImages.width,
      height: listingImages.height,
    })
    .from(listingImages)
    .where(inArray(listingImages.listingId, listingIds))
    .orderBy(listingImages.listingId, asc(listingImages.position));
  return new Map(rows.map(({ listingId, ...cover }) => [listingId, cover]));
}

export async function listActiveListings({ category, cursor }: { category?: string; cursor?: string }) {
  const where: SQL[] = [eq(listings.status, "active")];
  if (category) where.push(eq(categories.slug, category));
  if (cursor && CURSOR.test(cursor)) where.push(lt(listings.id, Number(cursor)));
  const rows = await db
    .select({
      id: listings.id,
      number: listings.number,
      title: listings.title,
      pricePaise: listings.pricePaise,
      originalPricePaise: listings.originalPricePaise,
      condition: listings.condition,
      locality: listings.locality,
      city: listings.city,
      createdAt: listings.createdAt,
      categoryName: categories.name,
      attributes: listings.attributes,
      schema: categoryVersions.schema,
    })
    .from(listings)
    .innerJoin(categories, eq(categories.id, listings.categoryId))
    .innerJoin(categoryVersions, eq(categoryVersions.id, listings.versionId))
    .where(and(...where))
    .orderBy(desc(listings.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  const coverOf = await covers(page.map((row) => row.id));
  return {
    items: page.map(({ id, attributes, schema, ...item }) => ({
      ...item,
      cover: coverOf.get(id) ?? null,
      highlights: highlights(schema, attributes),
    })),
    nextCursor: rows.length > PAGE_SIZE ? String(page[PAGE_SIZE - 1].id) : null,
  };
}

export async function getListing(number: number) {
  const [row] = await db
    .select({
      id: listings.id,
      number: listings.number,
      status: listings.status,
      title: listings.title,
      description: listings.description,
      pricePaise: listings.pricePaise,
      originalPricePaise: listings.originalPricePaise,
      condition: listings.condition,
      buyerNote: listings.buyerNote,
      locality: listings.locality,
      city: listings.city,
      createdAt: listings.createdAt,
      attributes: listings.attributes,
      categorySlug: categories.slug,
      categoryName: categories.name,
      versionId: listings.versionId,
      version: categoryVersions.version,
      schema: categoryVersions.schema,
    })
    .from(listings)
    .innerJoin(categories, eq(categories.id, listings.categoryId))
    .innerJoin(categoryVersions, eq(categoryVersions.id, listings.versionId))
    .where(and(eq(listings.number, number), eq(listings.status, "active")));
  if (!row) return null;
  const { id, ...listing } = row;
  const images = await db
    .select({
      url: listingImages.url,
      thumbUrl: listingImages.thumbUrl,
      width: listingImages.width,
      height: listingImages.height,
    })
    .from(listingImages)
    .where(eq(listingImages.listingId, id))
    .orderBy(asc(listingImages.position));
  return { ...listing, images };
}

export async function yourListings() {
  const user = await requireUser("/account/listings");
  const rows = await db
    .select({
      id: listings.id,
      number: listings.number,
      title: listings.title,
      pricePaise: listings.pricePaise,
      status: listings.status,
      createdAt: listings.createdAt,
    })
    .from(listings)
    .where(and(eq(listings.sellerId, user.id), ne(listings.status, "removed")))
    .orderBy(desc(listings.id));
  const coverOf = await covers(rows.map((row) => row.id));
  return rows.map(({ id, ...listing }) => ({ ...listing, cover: coverOf.get(id) ?? null }));
}
