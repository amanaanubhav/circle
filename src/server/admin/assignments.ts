import "server-only";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { fieldTypes, type Operator } from "@/engine";
import { categories, categoryFields, fields } from "@/server/db/schema";
import { AdminError, type Tx } from "./action";
import { lockCategory } from "./categories";
import { fieldValue } from "./fields";

const MAX_FIELDS = 40;

const operators: [Operator, ...Operator[]] = ["is", "is_not", "is_any_of", "includes", "at_least", "at_most", "answered"];

export const setCategoryFieldsInput = z.strictObject({
  categoryId: z.int().positive(),
  expectedRevision: z.int().min(0),
  rows: z
    .array(
      z.strictObject({
        fieldId: z.int().positive(),
        group: z.string().trim().min(1).max(40),
        requirement: z.enum(["required", "recommended", "optional"]),
        showWhen: z
          .strictObject({
            match: z.enum(["all", "any"]),
            rules: z
              .array(z.strictObject({ field: z.string().max(40), op: z.enum(operators), value: fieldValue.optional() }))
              .min(1)
              .max(12),
          })
          .nullable(),
        allowedOptions: z.array(z.string().max(80)).min(1).max(50).nullable(),
        highlight: z.boolean(),
      }),
    )
    .max(MAX_FIELDS, `A category can have at most ${MAX_FIELDS} fields`),
});

export async function setCategoryFields(tx: Tx, input: z.output<typeof setCategoryFieldsInput>) {
  const category = await lockCategory(tx, input.categoryId);
  if (category.revision !== input.expectedRevision) {
    throw new AdminError("This category was changed by someone else. Reload it to see their changes.");
  }
  const ids = input.rows.map((row) => row.fieldId);
  if (new Set(ids).size !== ids.length) throw new AdminError("A field can appear only once in a category");
  const found = ids.length === 0 ? [] : await tx.select().from(fields).where(inArray(fields.id, ids));
  const placed = new Map<string, (typeof found)[number]>();
  for (const row of input.rows) {
    const field = found.find((f) => f.id === row.fieldId);
    if (!field) throw new AdminError("One of the fields no longer exists");
    for (const rule of row.showWhen?.rules ?? []) {
      const source = placed.get(rule.field);
      if (!source) throw new AdminError(`${field.label} can only depend on a field placed before it`);
      if (!(fieldTypes[source.type].operators as Operator[]).includes(rule.op)) {
        throw new AdminError(`${source.label} cannot be compared with ${rule.op.replaceAll("_", " ")}`);
      }
    }
    const values = field.config.options?.map((o) => o.value) ?? [];
    if (row.allowedOptions?.some((value) => !values.includes(value))) {
      throw new AdminError(`${field.label} offers an option it does not have`);
    }
    placed.set(field.key, field);
  }
  await tx.delete(categoryFields).where(eq(categoryFields.categoryId, category.id));
  if (input.rows.length > 0) {
    await tx.insert(categoryFields).values(
      input.rows.map((row, position) => ({
        categoryId: category.id,
        fieldId: row.fieldId,
        position,
        groupName: row.group,
        requirement: row.requirement,
        showWhen: row.showWhen,
        allowedOptions: row.allowedOptions,
        highlight: row.highlight,
      })),
    );
  }
  const revision = category.revision + 1;
  await tx.update(categories).set({ revision, updatedAt: new Date() }).where(eq(categories.id, category.id));
  return { category, revision };
}
