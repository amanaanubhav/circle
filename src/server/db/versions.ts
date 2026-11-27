import "server-only";
import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db";
import { categoryVersions } from "@/server/db/schema";

export async function latestVersion(categoryId: number) {
  const [version] = await db
    .select()
    .from(categoryVersions)
    .where(eq(categoryVersions.categoryId, categoryId))
    .orderBy(desc(categoryVersions.version))
    .limit(1);
  return version;
}

export async function versionById(id: number) {
  const [version] = await db.select().from(categoryVersions).where(eq(categoryVersions.id, id));
  return version;
}
