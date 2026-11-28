import "server-only";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { z } from "zod";
import { compile } from "@/engine";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { categories, categoryFields, categoryVersions, listings } from "@/server/db/schema";
import { AdminError, type Tx } from "./action";
import { checksum, loadAllDrafts, loadDraft } from "./draft";

const MAX_CATEGORIES = 50;

const id = z.int().positive();
const name = z.string().trim().min(1).max(60);
const groupLabel = z.string().trim().min(1).max(40).nullable();

export const createCategoryInput = z.strictObject({ name, groupLabel: groupLabel.default(null), copyFrom: id.nullable().default(null) });
export const moveCategoryInput = z.strictObject({ id, direction: z.enum(["up", "down"]) });

export async function lockCategory(tx: Tx, categoryId: number) {
  const [category] = await tx.select().from(categories).where(eq(categories.id, categoryId)).for("update");
  if (!category) throw new AdminError("That category no longer exists");
  return category;
}

export async function createCategory(tx: Tx, input: z.output<typeof createCategoryInput>) {
  // serialises creates so the cap and the slug suffix cannot race
  await tx.execute(sql`lock table categories in share row exclusive mode`);
  const existing = await tx.select({ slug: categories.slug, position: categories.position }).from(categories);
  if (existing.length >= MAX_CATEGORIES) throw new AdminError(`There can be at most ${MAX_CATEGORIES} categories`);
  const base = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 55).replace(/-$/, "");
  if (!base) throw new AdminError("The name needs a letter or a number");
  const slugs = new Set(existing.map((row) => row.slug));
  let slug = base;
  for (let n = 2; slugs.has(slug); n++) slug = `${base}-${n}`;
  const position = Math.max(-1, ...existing.map((row) => row.position)) + 1;
  const [category] = await tx
    .insert(categories)
    .values({ slug, name: input.name, groupLabel: input.groupLabel, position })
    .returning({ id: categories.id, slug: categories.slug });
  if (input.copyFrom !== null) {
    const rows = await tx.select().from(categoryFields).where(eq(categoryFields.categoryId, input.copyFrom));
    if (rows.length === 0) throw new AdminError("The category to copy has no fields");
    await tx.insert(categoryFields).values(
      rows.map((row) => ({
        categoryId: category.id,
        fieldId: row.fieldId,
        position: row.position,
        groupName: row.groupName,
        requirement: row.requirement,
        showWhen: row.showWhen,
        allowedOptions: row.allowedOptions,
        highlight: row.highlight,
      })),
    );
  }
  return category;
}

export async function moveCategory(tx: Tx, input: z.output<typeof moveCategoryInput>) {
  const rows = await tx
    .select({ id: categories.id, name: categories.name, position: categories.position })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.id))
    .for("update");
  const from = rows.findIndex((row) => row.id === input.id);
  if (from === -1) throw new AdminError("That category no longer exists");
  const to = input.direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= rows.length) return rows[from];
  [rows[from], rows[to]] = [rows[to], rows[from]];
  for (const [position, row] of rows.entries()) {
    if (row.position !== position) await tx.update(categories).set({ position }).where(eq(categories.id, row.id));
  }
  return rows[to];
}

export async function listCategoriesForAdmin() {
  await requireAdmin();
  const [rows, drafts, live, listed] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.position), asc(categories.id)),
    loadAllDrafts(db),
    db
      .selectDistinctOn([categoryVersions.categoryId], {
        categoryId: categoryVersions.categoryId,
        version: categoryVersions.version,
        checksum: categoryVersions.checksum,
      })
      .from(categoryVersions)
      .orderBy(categoryVersions.categoryId, desc(categoryVersions.version)),
    db
      .select({ categoryId: listings.categoryId, count: count() })
      .from(listings)
      .where(eq(listings.status, "active"))
      .groupBy(listings.categoryId),
  ]);
  return rows.map((category) => {
    const draft = drafts.get(category.id) ?? [];
    const version = live.find((row) => row.categoryId === category.id);
    return {
      ...category,
      fieldCount: draft.filter((field) => !field.retired).length,
      listingCount: listed.find((row) => row.categoryId === category.id)?.count ?? 0,
      liveVersion: version?.version ?? null,
      hasUnpublishedChanges: version?.checksum !== checksum(compile(draft).schema),
    };
  });
}

export async function findCategory(param: string) {
  await requireAdmin();
  if (!/^\d{1,9}$/.test(param)) notFound();
  const categoryId = Number(param);
  const [[category], draft, [version], [listed]] = await Promise.all([
    db.select().from(categories).where(eq(categories.id, categoryId)),
    loadDraft(db, categoryId),
    db
      .select({ version: categoryVersions.version, checksum: categoryVersions.checksum })
      .from(categoryVersions)
      .where(eq(categoryVersions.categoryId, categoryId))
      .orderBy(desc(categoryVersions.version))
      .limit(1),
    db
      .select({ count: count() })
      .from(listings)
      .where(and(eq(listings.categoryId, categoryId), eq(listings.status, "active"))),
  ]);
  if (!category) notFound();
  return {
    ...category,
    listingCount: listed.count,
    liveVersion: version?.version ?? null,
    hasUnpublishedChanges: version?.checksum !== checksum(compile(draft).schema),
  };
}
