import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { categories, categoryVersions } from "@/server/db/schema";

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function activeCategories() {
  return db
    .select({ slug: categories.slug, name: categories.name, group: categories.groupLabel })
    .from(categories)
    .where(eq(categories.status, "active"))
    .orderBy(asc(categories.position), asc(categories.id));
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
