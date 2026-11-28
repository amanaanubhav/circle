import { desc, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Condition, Requirement, Value } from "@/engine";
import { AdminError, type Tx } from "@/server/admin/action";
import { setCategoryFields } from "@/server/admin/assignments";
import { createCategory, findCategory, listCategoriesForAdmin, moveCategory } from "@/server/admin/categories";
import { createField, listFields, retireField, retireOption, updateField } from "@/server/admin/fields";
import { publish, publishInput, reviewPublish } from "@/server/admin/publish";
import { fillRate, restoreVersion, versionHistory } from "@/server/admin/versions";
import { users } from "@/server/auth/schema";
import { db } from "@/server/db";
import { categoryVersions, listings } from "@/server/db/schema";

const session = vi.hoisted(() => ({ admin: true }));

vi.mock("@/server/auth/current-user", () => ({
  requireAdmin: async () => {
    if (!session.admin) throw new Error("not an admin");
  },
}));

function run<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return db.transaction(fn);
}

async function field(label: string, type: "select" | "boolean" | "number" | "text" = "select", options = ["Red", "Blue"]) {
  return run((tx) =>
    createField(tx, { label, type, config: {}, options: type === "select" ? options : [] }),
  );
}

beforeEach(async () => {
  session.admin = true;
  await db.execute(
    sql`truncate audit_log, listing_images, listings, category_versions, category_fields, fields, categories, users restart identity cascade`,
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
    const paint = await run((tx) => createCategory(tx, { name: "Paint", groupLabel: null, copyFrom: null }));
    await db.execute(sql`insert into category_fields (category_id, field_id, position, show_when)
      values (${paint.id}, ${colour.id}, 0, null),
             (${paint.id}, ${shade.id}, 1, ${JSON.stringify({ match: "all", rules: [{ field: "colour", op: "is", value: "red" }] })}::jsonb)`);
    await expect(run((tx) => retireField(tx, { id: colour.id }))).rejects.toThrow("Edit the rule first");
    await expect(run((tx) => retireOption(tx, { id: colour.id, value: "red" }))).rejects.toThrow("Edit the rule first");
    await run((tx) => retireOption(tx, { id: colour.id, value: "blue" }));
    const [row] = await listFields().then((rows) => rows.filter((r) => r.id === colour.id));
    expect(row.config.options?.[1]).toEqual({ value: "blue", label: "Blue", retired: true });
    expect(row.usedIn).toEqual([{ categoryId: paint.id, name: "Paint" }]);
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
    const created = [];
    for (const name of ["Beds", "Sofas", "Tables"]) {
      created.push(await run((tx) => createCategory(tx, { name, groupLabel: null, copyFrom: null })));
    }
    const [beds, , tables] = created;
    await run((tx) => moveCategory(tx, { id: tables.id, direction: "up" }));
    await run((tx) => moveCategory(tx, { id: beds.id, direction: "up" }));
    expect((await listCategoriesForAdmin()).map((row) => row.name)).toEqual(["Beds", "Tables", "Sofas"]);
  });

  it("finds one category by its id and answers 404 for any other", async () => {
    const paint = await run((tx) => createCategory(tx, { name: "Paint", groupLabel: null, copyFrom: null }));
    expect(await findCategory(String(paint.id))).toMatchObject({ name: "Paint", liveVersion: null, listingCount: 0 });
    for (const param of [String(paint.id + 1), "1 or 1=1"]) await expect(findCategory(param)).rejects.toThrow("404");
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
    ).rejects.toThrow("Changed by someone else");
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

describe("publish review, publish and history", () => {
  async function paint() {
    const colour = await field("Colour", "select", ["Red", "Blue", "Green"]);
    const shade = await field("Shade", "text");
    const category = await run((tx) => createCategory(tx, { name: "Paint", groupLabel: null, copyFrom: null }));
    await run((tx) =>
      setCategoryFields(tx, {
        categoryId: category.id,
        expectedRevision: 0,
        rows: [
          { fieldId: colour.id, group: "Details", requirement: "optional", showWhen: null, allowedOptions: null, highlight: false },
          {
            fieldId: shade.id,
            group: "Details",
            requirement: "optional",
            showWhen: { match: "all", rules: [{ field: "colour", op: "is", value: "red" }] },
            allowedOptions: null,
            highlight: false,
          },
        ],
      }),
    );
    const first = await reviewPublish(category.id);
    const { version } = await run((tx) =>
      publish(tx, { categoryId: category.id, expectedChecksum: first.checksum, note: "First version" }),
    );
    return { colour, shade, category, versionId: version.id };
  }

  async function change(categoryId: number, revision: number, colourRow: { fieldId: number; requirement: Requirement }, shadeId: number) {
    await run((tx) =>
      setCategoryFields(tx, {
        categoryId,
        expectedRevision: revision,
        rows: [
          { ...colourRow, group: "Details", showWhen: null, allowedOptions: null, highlight: false },
          { fieldId: shadeId, group: "Details", requirement: "required", showWhen: null, allowedOptions: null, highlight: false },
        ],
      }),
    );
  }

  let number = 100000;
  async function listing(sellerId: number, categoryId: number, versionId: number, attributes: Record<string, Value>) {
    number++;
    await db.insert(listings).values({
      number,
      categoryId,
      versionId,
      title: `Paint tin ${number}`,
      pricePaise: 50000,
      condition: "brand-new",
      locality: "Indiranagar",
      pinCode: "560038",
      attributes,
      sellerId,
      clientKeyHash: `key-${number}`,
    });
  }

  it("publishes the first version and marks the category active", async () => {
    const { category } = await paint();
    const [row] = await listCategoriesForAdmin();
    expect([row.status, row.liveVersion, row.hasUnpublishedChanges]).toEqual(["active", 1, false]);
    expect(await findCategory(String(category.id))).toMatchObject({ status: "active", liveVersion: 1, hasUnpublishedChanges: false });
    expect((await versionHistory(category.id)).map((v) => [v.version, v.note])).toEqual([[1, "First version"]]);
  });

  it("refuses to publish a schema that has not changed", async () => {
    const { category } = await paint();
    const review = await reviewPublish(category.id);
    expect(review.unchanged).toBe(true);
    await expect(
      run((tx) => publish(tx, { categoryId: category.id, expectedChecksum: review.checksum, note: "Again" })),
    ).rejects.toThrow("Nothing has changed since version 1");
  });

  it("refuses a checksum from a review the draft has since moved past", async () => {
    const { category, colour, shade } = await paint();
    await change(category.id, 1, { fieldId: colour.id, requirement: "recommended" }, shade.id);
    const stale = await reviewPublish(category.id);
    await change(category.id, 2, { fieldId: colour.id, requirement: "required" }, shade.id);
    await expect(
      run((tx) => publish(tx, { categoryId: category.id, expectedChecksum: stale.checksum, note: "Stale" })),
    ).rejects.toThrow("changed since you reviewed it");
  });

  it("refuses a blocked change", async () => {
    const { category, colour, shade } = await paint();
    await run((tx) =>
      setCategoryFields(tx, {
        categoryId: category.id,
        expectedRevision: 1,
        rows: [
          { fieldId: colour.id, group: "Details", requirement: "optional", showWhen: null, allowedOptions: ["blue", "green"], highlight: false },
          {
            fieldId: shade.id,
            group: "Details",
            requirement: "optional",
            showWhen: { match: "all", rules: [{ field: "colour", op: "is", value: "red" }] },
            allowedOptions: null,
            highlight: false,
          },
        ],
      }),
    );
    const review = await reviewPublish(category.id);
    expect(review.changes.some((c) => c.class === "blocked")).toBe(true);
    await expect(
      run((tx) => publish(tx, { categoryId: category.id, expectedChecksum: review.checksum, note: "Drop red" })),
    ).rejects.toThrow("This cannot be published");
  });

  it("counts the active listings each change affects", async () => {
    const [seller] = await db.insert(users).values({ email: "seller@example.com", displayName: "Seller", passwordHash: "x" }).returning();
    const { category, colour, shade, versionId } = await paint();
    await listing(seller.id, category.id, versionId, { colour: "red", shade: "Crimson" });
    await listing(seller.id, category.id, versionId, { colour: "blue" });
    await listing(seller.id, category.id, versionId, {});
    await change(category.id, 1, { fieldId: colour.id, requirement: "required" }, shade.id);
    const review = await reviewPublish(category.id);
    const affected = Object.fromEntries(review.changes.map((c) => [c.summary, c.affected]));
    expect(affected).toMatchObject({ "Colour is now required": 1, "Shade is now required": 2 });
    expect(await fillRate(category.id)).toEqual({
      total: 3,
      fields: [
        { key: "colour", filled: 2 },
        { key: "shade", filled: 1 },
      ],
    });
    await run((tx) => publish(tx, { categoryId: category.id, expectedChecksum: review.checksum, note: "Require both" }));
    expect((await versionHistory(category.id)).map((v) => [v.version, v.listingCount])).toEqual([
      [2, 0],
      [1, 3],
    ]);
  });

  it("stores no note when the admin leaves it blank", async () => {
    const { category, colour, shade } = await paint();
    await change(category.id, 1, { fieldId: colour.id, requirement: "required" }, shade.id);
    const review = await reviewPublish(category.id);
    const input = publishInput.parse({ categoryId: category.id, expectedChecksum: review.checksum, note: "  " });
    await run((tx) => publish(tx, input));
    expect((await versionHistory(category.id))[0].note).toBeNull();
  });

  it("counts the active listings that hold a value for each field", async () => {
    const [seller] = await db.insert(users).values({ email: "seller@example.com", displayName: "Seller", passwordHash: "x" }).returning();
    const { category, versionId } = await paint();
    await listing(seller.id, category.id, versionId, { colour: "red", shade: "Crimson" });
    await listing(seller.id, category.id, versionId, { colour: "blue" });
    await listing(seller.id, category.id, versionId, { colour: "green" });
    await db.execute(sql`update listings set status = 'sold' where attributes ->> 'colour' = 'green'`);
    expect((await listFields()).map((f) => [f.key, f.listingCount])).toEqual([
      ["colour", 2],
      ["shade", 1],
    ]);
  });

  it("restores an old version as a new version that copies its schema", async () => {
    const { category, colour, shade, versionId } = await paint();
    await change(category.id, 1, { fieldId: colour.id, requirement: "required" }, shade.id);
    const review = await reviewPublish(category.id);
    await run((tx) => publish(tx, { categoryId: category.id, expectedChecksum: review.checksum, note: "Require both" }));
    const restored = await run((tx) => restoreVersion(tx, { id: versionId }));
    expect(restored.version.version).toBe(3);
    const [v3, , v1] = await db.select().from(categoryVersions).orderBy(desc(categoryVersions.version));
    expect([v3.checksum, v3.schema, v3.note]).toEqual([v1.checksum, v1.schema, "Restored version 1"]);
    expect((await reviewPublish(category.id)).changes.length).toBeGreaterThan(0);
    await expect(run((tx) => restoreVersion(tx, { id: versionId }))).rejects.toThrow("already has this schema");
  });
});

describe("admin reads", () => {
  it("refuse anyone who is not an admin", async () => {
    session.admin = false;
    const reads = [listCategoriesForAdmin, listFields, () => findCategory("1"), () => reviewPublish(1), () => versionHistory(1), () => fillRate(1)];
    for (const read of reads) {
      await expect(read()).rejects.toThrow("not an admin");
    }
  });
});
