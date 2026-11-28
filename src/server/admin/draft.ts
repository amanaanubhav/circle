import "server-only";
import { createHash } from "node:crypto";
import { asc, eq } from "drizzle-orm";
import { canonicalJson, type CompiledSchema, type DraftField } from "@/engine";
import type { db } from "@/server/db";
import { categoryFields, fields } from "@/server/db/schema";
import type { Tx } from "./admin-action";

const draftColumns = {
  categoryId: categoryFields.categoryId,
  key: fields.key,
  label: fields.label,
  type: fields.type,
  config: fields.config,
  retiredAt: fields.retiredAt,
  group: categoryFields.groupName,
  requirement: categoryFields.requirement,
  showWhen: categoryFields.showWhen,
  allowedOptions: categoryFields.allowedOptions,
  highlight: categoryFields.highlight,
};

function draftQuery(executor: Tx | typeof db) {
  return executor
    .select(draftColumns)
    .from(categoryFields)
    .innerJoin(fields, eq(fields.id, categoryFields.fieldId))
    .orderBy(asc(categoryFields.categoryId), asc(categoryFields.position))
    .$dynamic();
}

function toDraft(row: Awaited<ReturnType<typeof draftQuery>>[number]): DraftField {
  return {
    key: row.key,
    label: row.label,
    type: row.type,
    config: row.config,
    retired: row.retiredAt !== null,
    group: row.group,
    requirement: row.requirement,
    showWhen: row.showWhen,
    allowedOptions: row.allowedOptions,
    highlight: row.highlight,
  };
}

export async function loadDraft(executor: Tx | typeof db, categoryId: number): Promise<DraftField[]> {
  const rows = await draftQuery(executor).where(eq(categoryFields.categoryId, categoryId));
  return rows.map(toDraft);
}

export async function loadAllDrafts(executor: typeof db): Promise<Map<number, DraftField[]>> {
  const drafts = new Map<number, DraftField[]>();
  for (const row of await draftQuery(executor)) {
    drafts.set(row.categoryId, [...(drafts.get(row.categoryId) ?? []), toDraft(row)]);
  }
  return drafts;
}

export function checksum(schema: CompiledSchema): string {
  return createHash("sha256").update(canonicalJson(schema)).digest("hex");
}
