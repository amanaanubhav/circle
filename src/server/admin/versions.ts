import "server-only";
import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { diff } from "@/engine";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { categoryVersions, listings } from "@/server/db/schema";
import { AdminError, type Tx } from "./admin-action";
import { lockCategory } from "./categories";
import { loadDraft } from "./draft";
import { countAffected, insertVersion, liveVersion } from "./publish";

export const restoreVersionInput = z.strictObject({ id: z.int().positive() });

export async function versionHistory(categoryId: number) {
  await requireAdmin();
  const [versions, listed] = await Promise.all([
    db
      .select({
        id: categoryVersions.id,
        version: categoryVersions.version,
        note: categoryVersions.note,
        changeReport: categoryVersions.changeReport,
        publishedAt: categoryVersions.publishedAt,
      })
      .from(categoryVersions)
      .where(eq(categoryVersions.categoryId, categoryId))
      .orderBy(desc(categoryVersions.version)),
    db
      .select({ versionId: listings.versionId, count: count() })
      .from(listings)
      .where(and(eq(listings.categoryId, categoryId), eq(listings.status, "active")))
      .groupBy(listings.versionId),
  ]);
  return versions.map((version) => ({
    ...version,
    listingCount: listed.find((row) => row.versionId === version.id)?.count ?? 0,
  }));
}

export async function restoreVersion(tx: Tx, input: z.output<typeof restoreVersionInput>) {
  const [old] = await tx.select().from(categoryVersions).where(eq(categoryVersions.id, input.id));
  if (!old) throw new AdminError("That version no longer exists");
  const category = await lockCategory(tx, old.categoryId);
  const live = await liveVersion(tx, category.id);
  if (live?.checksum === old.checksum) throw new AdminError(`Version ${live.version} already has this schema`);
  const changes = await countAffected(tx, category.id, diff(live?.schema ?? null, old.schema));
  const version = await insertVersion(tx, category.id, live, old.schema, changes, `Restored version ${old.version}`);
  return { category, restored: old.version, version };
}

export async function fillRate(categoryId: number) {
  await requireAdmin();
  const [draft, rows] = await Promise.all([
    loadDraft(db, categoryId),
    db
      .select({ attributes: listings.attributes })
      .from(listings)
      .where(and(eq(listings.categoryId, categoryId), eq(listings.status, "active"))),
  ]);
  return {
    total: rows.length,
    fields: draft.map((field) => ({ key: field.key, filled: rows.filter((row) => Object.hasOwn(row.attributes, field.key)).length })),
  };
}
