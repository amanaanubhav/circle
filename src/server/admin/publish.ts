import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { compile, diff, isAffected, type Change, type CompiledSchema } from "@/engine";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { categories, categoryVersions, listings } from "@/server/db/schema";
import { AdminError, type Tx } from "./admin-action";
import { lockCategory } from "./categories";
import { checksum, loadDraft } from "./draft";

export type CountedChange = Change & { affected: number };

export const publishInput = z.strictObject({
  categoryId: z.int().positive(),
  expectedChecksum: z.string().regex(/^[0-9a-f]{64}$/),
  note: z.string().trim().max(200).optional(),
});

export async function liveVersion(executor: Tx | typeof db, categoryId: number) {
  const [version] = await executor
    .select()
    .from(categoryVersions)
    .where(eq(categoryVersions.categoryId, categoryId))
    .orderBy(desc(categoryVersions.version))
    .limit(1);
  return version ?? null;
}

export async function countAffected(executor: Tx | typeof db, categoryId: number, changes: Change[]): Promise<CountedChange[]> {
  const rows = await executor
    .select({ attributes: listings.attributes })
    .from(listings)
    .where(and(eq(listings.categoryId, categoryId), eq(listings.status, "active")));
  return changes.map((change) => ({
    ...change,
    affected: rows.filter((row) => isAffected(change, row.attributes)).length,
  }));
}

export async function insertVersion(
  tx: Tx,
  categoryId: number,
  previous: { version: number } | null,
  schema: CompiledSchema,
  changeReport: CountedChange[],
  note: string | null,
) {
  const [version] = await tx
    .insert(categoryVersions)
    .values({ categoryId, version: (previous?.version ?? 0) + 1, checksum: checksum(schema), schema, changeReport, note })
    .returning({ id: categoryVersions.id, version: categoryVersions.version });
  await tx.update(categories).set({ status: "active", updatedAt: new Date() }).where(eq(categories.id, categoryId));
  return version;
}

async function review(executor: Tx | typeof db, categoryId: number) {
  const { schema, diagnostics } = compile(await loadDraft(executor, categoryId));
  const live = await liveVersion(executor, categoryId);
  const changes = await countAffected(executor, categoryId, diff(live?.schema ?? null, schema));
  return { schema, checksum: checksum(schema), diagnostics, changes, live };
}

export async function reviewPublish(categoryId: number) {
  await requireAdmin();
  const { live, ...result } = await review(db, categoryId);
  return { ...result, liveVersion: live?.version ?? null, unchanged: live?.checksum === result.checksum };
}

export async function publish(tx: Tx, input: z.output<typeof publishInput>) {
  const category = await lockCategory(tx, input.categoryId);
  const { schema, checksum, diagnostics, changes, live } = await review(tx, category.id);
  if (checksum !== input.expectedChecksum) {
    throw new AdminError("The draft changed since you reviewed it. Review it again.");
  }
  if (live?.checksum === checksum) throw new AdminError(`Nothing has changed since version ${live.version}`);
  const blocked = changes.find((change) => change.class === "blocked");
  if (blocked) throw new AdminError(`This cannot be published: ${blocked.summary}`);
  if (diagnostics.length > 0) throw new AdminError(`Fix the draft before publishing: ${diagnostics[0].message}`);
  const version = await insertVersion(tx, category.id, live, schema, changes, input.note || null);
  return { category, version };
}
