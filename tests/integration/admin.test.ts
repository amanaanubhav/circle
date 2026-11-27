import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { AdminError, type Tx } from "@/server/admin/action";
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
