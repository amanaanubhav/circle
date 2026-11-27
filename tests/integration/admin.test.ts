import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { Condition } from "@/engine";
import { AdminError, type Tx } from "@/server/admin/action";
import { setCategoryFields } from "@/server/admin/assignments";
import { createCategory, listCategoriesForAdmin, moveCategory } from "@/server/admin/categories";
import { createField, listFields, retireField, retireOption, updateField } from "@/server/admin/fields";
import { db } from "@/server/db";

function run<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(fn);
}

async function field(label: string, type: "select" | "boolean" | "number" | "text" = "select", options = ["Red", "Blue"]) {
  return run((tx) =>
    createField(tx, { label, type, config: {}, options: type === "select" ? options : [] }),
  );
}

beforeEach(async () => {
  await db.execute(
    sql`truncate audit_log, listing_images, listings, category_versions, category_fields, fields, categories restart identity cascade`,
  );
});

describe("field library", () => {
  it("generates a key from the label and keeps it unique", async () => {
    const first = await field("Screen size (inches)", "number");
    const second = await field("Screen size inches", "number");
    const numeric = await field("4G support", "boolean");
    expect([first.key, second.key, numeric.key]).toEqual(["screen_size_inches", "screen_size_inches_2", "field_4g_support"]);
  });

  it("refuses a setting the field type does not have", async () => {
    await expect(
      run((tx) => createField(tx, { label: "Model", type: "text", config: { unit: "cm" }, options: [] })),
    ).rejects.toThrow(AdminError);
  });

  it("refuses more than fifty options", async () => {
    const labels = Array.from({ length: 51 }, (_, n) => `Option ${n}`);
    await expect(field("Brand", "select", labels)).rejects.toThrow("at most 50 options");
  });

  it("relabels and adds options without changing stored values or the unit", async () => {
    const { id } = await run((tx) =>
      createField(tx, { label: "Weight", type: "number", config: { unit: "kg", integer: true }, options: [] }),
    );
    await run((tx) => updateField(tx, { id, label: "Weight", config: { max: 50 }, addOptions: [], relabelOptions: [] }));
    const colour = await field("Colour");
    await run((tx) =>
      updateField(tx, {
        id: colour.id,
        label: "Colour",
        config: {},
        addOptions: ["Dark green"],
        relabelOptions: [{ value: "red", label: "Crimson" }],
      }),
    );
    const [weight, saved] = await listFields().then((rows) => [rows.find((r) => r.id === id), rows.find((r) => r.id === colour.id)]);
    expect(weight?.config).toEqual({ unit: "kg", integer: true, max: 50 });
    expect(saved?.config.options).toEqual([
      { value: "red", label: "Crimson" },
      { value: "blue", label: "Blue" },
      { value: "dark-green", label: "Dark green" },
    ]);
  });

  it("refuses an added option that collides with an existing value", async () => {
    const { id } = await field("Colour");
    await expect(
      run((tx) => updateField(tx, { id, label: "Colour", config: {}, addOptions: ["RED"], relabelOptions: [] })),
    ).rejects.toThrow("too close to the option Red");
  });

  it("refuses to retire a field or option that a rule depends on", async () => {
    const colour = await field("Colour");
    const shade = await field("Shade", "text");
    await db.execute(sql`insert into categories (slug, name) values ('paint', 'Paint')`);
    await db.execute(sql`insert into category_fields (category_id, field_id, position, show_when)
      values (1, ${colour.id}, 0, null),
             (1, ${shade.id}, 1, ${JSON.stringify({ match: "all", rules: [{ field: "colour", op: "is", value: "red" }] })}::jsonb)`);
    await expect(run((tx) => retireField(tx, { id: colour.id }))).rejects.toThrow("Edit the rule first");
    await expect(run((tx) => retireOption(tx, { id: colour.id, value: "red" }))).rejects.toThrow("Edit the rule first");
    await run((tx) => retireOption(tx, { id: colour.id, value: "blue" }));
    const [row] = await listFields().then((rows) => rows.filter((r) => r.id === colour.id));
    expect(row.config.options?.[1]).toEqual({ value: "blue", label: "Blue", retired: true });
    expect(row.usedIn).toEqual([{ categoryId: 1, name: "Paint" }]);
  });
});

describe("categories", () => {
  it("copies another category's assignments and lists counts", async () => {
    const colour = await field("Colour");
    const source = await run((tx) => createCategory(tx, { name: "Paint", groupLabel: null, copyFrom: null }));
    await db.execute(sql`insert into category_fields (category_id, field_id, position) values (${source.id}, ${colour.id}, 0)`);
    const copy = await run((tx) => createCategory(tx, { name: "Paint", groupLabel: "Home", copyFrom: source.id }));
    expect(copy.slug).toBe("paint-2");
    const rows = await listCategoriesForAdmin();
    expect(rows.map((row) => [row.slug, row.fieldCount, row.listingCount, row.liveVersion, row.hasUnpublishedChanges])).toEqual([
      ["paint", 1, 0, null, true],
      ["paint-2", 1, 0, null, true],
    ]);
  });

  it("moves a category past its neighbour", async () => {
    for (const name of ["Beds", "Sofas", "Tables"]) await run((tx) => createCategory(tx, { name, groupLabel: null, copyFrom: null }));
    await run((tx) => moveCategory(tx, { id: 3, direction: "up" }));
    await run((tx) => moveCategory(tx, { id: 1, direction: "up" }));
    expect((await listCategoriesForAdmin()).map((row) => row.name)).toEqual(["Beds", "Tables", "Sofas"]);
  });

  it("refuses a fifty-first category", async () => {
    for (let n = 1; n <= 50; n++) await run((tx) => createCategory(tx, { name: `Category ${n}`, groupLabel: null, copyFrom: null }));
    await expect(run((tx) => createCategory(tx, { name: "One more", groupLabel: null, copyFrom: null }))).rejects.toThrow(
      "at most 50 categories",
    );
  });
});

describe("category field assignments", () => {
  async function paint() {
    const colour = await field("Colour");
    const shade = await field("Shade", "text");
    const category = await run((tx) => createCategory(tx, { name: "Paint", groupLabel: null, copyFrom: null }));
    return { colour, shade, category };
  }

  function row(fieldId: number, showWhen: Condition | null = null) {
    return { fieldId, group: "Details", requirement: "optional" as const, showWhen, allowedOptions: null, highlight: false };
  }

  const redOnly: Condition = { match: "all", rules: [{ field: "colour", op: "is", value: "red" }] };

  it("saves the rows in order and bumps the revision", async () => {
    const { colour, shade, category } = await paint();
    const saved = await run((tx) =>
      setCategoryFields(tx, { categoryId: category.id, expectedRevision: 0, rows: [row(colour.id), row(shade.id, redOnly)] }),
    );
    expect(saved.revision).toBe(1);
    expect((await listCategoriesForAdmin())[0].fieldCount).toBe(2);
  });

  it("refuses a save made against an older revision", async () => {
    const { colour, category } = await paint();
    await run((tx) => setCategoryFields(tx, { categoryId: category.id, expectedRevision: 0, rows: [row(colour.id)] }));
    await expect(
      run((tx) => setCategoryFields(tx, { categoryId: category.id, expectedRevision: 0, rows: [] })),
    ).rejects.toThrow("changed by someone else");
  });

  it("refuses a rule that points at a later field", async () => {
    const { colour, shade, category } = await paint();
    const backward: Condition = { match: "all", rules: [{ field: "shade", op: "answered" }] };
    await expect(
      run((tx) =>
        setCategoryFields(tx, { categoryId: category.id, expectedRevision: 0, rows: [row(colour.id, backward), row(shade.id)] }),
      ),
    ).rejects.toThrow("placed before it");
  });

  it("refuses an operator the source field does not offer", async () => {
    const { colour, shade, category } = await paint();
    const atLeast: Condition = { match: "all", rules: [{ field: "colour", op: "at_least", value: 3 }] };
    await expect(
      run((tx) =>
        setCategoryFields(tx, { categoryId: category.id, expectedRevision: 0, rows: [row(colour.id), row(shade.id, atLeast)] }),
      ),
    ).rejects.toThrow("cannot be compared with at least");
  });
});
