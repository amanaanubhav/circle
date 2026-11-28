import "server-only";
import { and, asc, count, eq, getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";
import { fieldTypes, kindOf, type FieldConfig, type FieldType, type Option } from "@/engine";
import { requireAdmin } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { categories, categoryFields, fields, listings } from "@/server/db/schema";
import { AdminError, type Tx } from "./action";

const MAX_OPTIONS = 50;
const RESERVED_KEYS = new Set(["constructor", "prototype"]);

const id = z.int().positive();
const label = z.string().trim().min(1).max(80);
export const fieldValue = z.union([
  z.string().max(2000),
  z.number(),
  z.boolean(),
  z.array(z.string().max(80)).max(MAX_OPTIONS),
  z.strictObject({ l: z.number(), w: z.number(), h: z.number() }),
]);

const settings = {
  help: z.string().trim().max(300).optional(),
  placeholder: z.string().trim().max(80).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  minLength: z.int().min(0).max(2000).optional(),
  maxLength: z.int().min(1).max(2000).optional(),
  minItems: z.int().min(0).max(MAX_OPTIONS).optional(),
  maxItems: z.int().min(1).max(MAX_OPTIONS).optional(),
  range: z.enum(["any", "past", "future"]).optional(),
  default: fieldValue.optional(),
};

export const createFieldInput = z.strictObject({
  label,
  type: z.enum(Object.keys(fieldTypes) as [FieldType, ...FieldType[]]),
  config: z.strictObject({ ...settings, unit: z.string().trim().min(1).max(12).optional(), integer: z.boolean().optional() }),
  options: z.array(label).max(MAX_OPTIONS).default([]),
});

export const updateFieldInput = z.strictObject({
  id,
  label,
  config: z.strictObject(settings),
  addOptions: z.array(label).max(MAX_OPTIONS).default([]),
  relabelOptions: z.array(z.strictObject({ value: z.string().max(80), label })).max(MAX_OPTIONS).default([]),
});

export const retireFieldInput = z.strictObject({ id });

export const retireOptionInput = z.strictObject({ id, value: z.string().max(80) });

function takesOptions(type: FieldType): boolean {
  return (fieldTypes[type].config as string[]).includes("options");
}

function checkConfig(type: FieldType, config: FieldConfig, options: Option[]) {
  const allowed: string[] = fieldTypes[type].config;
  const extra = Object.keys(config).find((key) => !allowed.includes(key));
  if (extra) throw new AdminError(`A ${type} field has no ${extra} setting`);
  if (type === "text" && (config.maxLength ?? 0) > 200) throw new AdminError("A short text field allows at most 200 characters");
  if (type === "dimensions" && config.unit && !["cm", "in"].includes(config.unit)) {
    throw new AdminError("Measure dimensions in cm or in");
  }
  if (takesOptions(type) && options.length > MAX_OPTIONS) {
    throw new AdminError(`A field can have at most ${MAX_OPTIONS} options`);
  }
}

function addOptions(options: Option[], labels: string[]): Option[] {
  const next = [...options];
  for (const optionLabel of labels) {
    const value = optionLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!value) throw new AdminError(`The option ${optionLabel} needs a letter or a number`);
    const existing = next.find((o) => o.value === value);
    if (existing) {
      throw new AdminError(`${optionLabel} is too close to the ${existing.retired ? "retired " : ""}option ${existing.label}`);
    }
    next.push({ value, label: optionLabel });
  }
  return next;
}

async function uniqueKey(tx: Tx, fromLabel: string): Promise<string> {
  let base = fromLabel.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  if (!/^[a-z]/.test(base)) base = `field_${base}`.replace(/_$/, "");
  base = base.slice(0, 36).replace(/_$/, "");
  const taken = new Set((await tx.select({ key: fields.key }).from(fields)).map((row) => row.key));
  let key = base;
  for (let n = 2; taken.has(key) || RESERVED_KEYS.has(key); n++) key = `${base}_${n}`;
  return key;
}

async function lockField(tx: Tx, fieldId: number) {
  const [field] = await tx.select().from(fields).where(eq(fields.id, fieldId)).for("update");
  if (!field) throw new AdminError("That field no longer exists");
  return field;
}

async function rulesUsing(tx: Tx, key: string) {
  return tx
    .select({ showWhen: categoryFields.showWhen, category: categories.name })
    .from(categoryFields)
    .innerJoin(categories, eq(categories.id, categoryFields.categoryId))
    .where(sql`${categoryFields.showWhen} -> 'rules' @> ${JSON.stringify([{ field: key }])}::jsonb`);
}

export async function createField(tx: Tx, input: z.output<typeof createFieldInput>) {
  const options = addOptions([], input.options);
  const config: FieldConfig = { ...input.config };
  if (takesOptions(input.type)) config.options = options;
  else if (options.length > 0) throw new AdminError(`A ${input.type} field has no options`);
  checkConfig(input.type, config, options);
  const key = await uniqueKey(tx, input.label);
  const [row] = await tx
    .insert(fields)
    .values({ key, label: input.label, type: input.type, kind: kindOf(input.type), config })
    .returning({ id: fields.id, key: fields.key });
  return row;
}

export async function updateField(tx: Tx, input: z.output<typeof updateFieldInput>) {
  const field = await lockField(tx, input.id);
  let options = field.config.options ?? [];
  for (const { value, label: optionLabel } of input.relabelOptions) {
    if (!options.some((o) => o.value === value)) throw new AdminError("One of the options no longer exists");
    options = options.map((o) => (o.value === value ? { ...o, label: optionLabel } : o));
  }
  options = addOptions(options, input.addOptions);
  const config: FieldConfig = { ...input.config };
  if (field.config.unit !== undefined) config.unit = field.config.unit;
  if (field.config.integer !== undefined) config.integer = field.config.integer;
  if (takesOptions(field.type)) config.options = options;
  checkConfig(field.type, config, options);
  await tx.update(fields).set({ label: input.label, config, updatedAt: new Date() }).where(eq(fields.id, field.id));
  return field;
}

export async function retireField(tx: Tx, input: z.output<typeof retireFieldInput>) {
  const field = await lockField(tx, input.id);
  const [rule] = await rulesUsing(tx, field.key);
  if (rule) throw new AdminError(`A rule in ${rule.category} depends on ${field.label}. Edit the rule first.`);
  await tx.update(fields).set({ retiredAt: new Date(), updatedAt: new Date() }).where(eq(fields.id, field.id));
  return field;
}

export async function retireOption(tx: Tx, input: z.output<typeof retireOptionInput>) {
  const field = await lockField(tx, input.id);
  const options = field.config.options ?? [];
  const option = options.find((o) => o.value === input.value);
  if (!option) throw new AdminError("That option no longer exists");
  for (const { showWhen, category } of await rulesUsing(tx, field.key)) {
    const uses = showWhen?.rules.some(
      (rule) => rule.field === field.key && (rule.value === option.value || (Array.isArray(rule.value) && rule.value.includes(option.value))),
    );
    if (uses) throw new AdminError(`A rule in ${category} depends on ${option.label}. Edit the rule first.`);
  }
  const config = { ...field.config, options: options.map((o) => (o === option ? { ...o, retired: true } : o)) };
  await tx.update(fields).set({ config, updatedAt: new Date() }).where(eq(fields.id, field.id));
  return { field, option };
}

export async function listFields() {
  await requireAdmin();
  const [rows, uses] = await Promise.all([
    db
      .select({ ...getTableColumns(fields), listingCount: count(listings.id) })
      .from(fields)
      .leftJoin(listings, and(eq(listings.status, "active"), sql`${listings.attributes} ? ${fields.key}`))
      .groupBy(fields.id)
      .orderBy(asc(fields.label)),
    db
      .select({ fieldId: categoryFields.fieldId, categoryId: categories.id, name: categories.name })
      .from(categoryFields)
      .innerJoin(categories, eq(categories.id, categoryFields.categoryId))
      .orderBy(asc(categories.name)),
  ]);
  return rows.map((field) => ({
    ...field,
    usedIn: uses.filter((use) => use.fieldId === field.id).map(({ categoryId, name }) => ({ categoryId, name })),
  }));
}
