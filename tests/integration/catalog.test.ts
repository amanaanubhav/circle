import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { activeCategories, publishedSchema } from "@/server/catalog";
import { pool, resetTables } from "./db";

beforeEach(resetTables);
afterAll(() => pool.end());

async function category(slug: string, status: string, position = 0) {
  const { rows } = await pool.query<{ id: string }>(
    "insert into categories (slug, name, status, position, group_label) values ($1, $1, $2, $3, 'Phones') returning id",
    [slug, status, position],
  );
  return rows[0].id;
}

async function publish(categoryId: string, version: number, keys: string[]) {
  const fields = keys.map((key) => ({ key, label: key, type: "text", kind: "string", group: "Details" }));
  const { rows } = await pool.query<{ id: string }>(
    `insert into category_versions (category_id, version, checksum, schema)
     values ($1, $2, repeat('a', 64), $3) returning id`,
    [categoryId, version, { fields }],
  );
  return Number(rows[0].id);
}

describe("catalog", () => {
  it("lists only active categories, ordered by position", async () => {
    await category("tablets", "active", 2);
    await category("phones", "active", 1);
    await category("cameras", "draft", 0);
    expect(await activeCategories()).toEqual([
      { slug: "phones", name: "phones", group: "Phones" },
      { slug: "tablets", name: "tablets", group: "Phones" },
    ]);
  });

  it("serves the latest published version", async () => {
    const id = await category("phones", "active");
    await publish(id, 1, ["brand"]);
    const latest = await publish(id, 2, ["brand", "model"]);
    const schema = await publishedSchema("phones");
    expect(schema).toMatchObject({ versionId: latest, version: 2, category: { slug: "phones" } });
    expect(schema?.fields.map((f) => f.key)).toEqual(["brand", "model"]);
  });

  it("never serves a draft", async () => {
    const id = await category("phones", "draft");
    await publish(id, 1, ["brand"]);
    await category("tablets", "active");
    await pool.query(
      `insert into fields (key, label, type, kind) values ('draft_only', 'Draft only', 'text', 'string');
       insert into category_fields (category_id, field_id, position)
         select c.id, f.id, 0 from categories c, fields f where c.slug = 'tablets'`,
    );
    expect(await publishedSchema("phones")).toBeNull();
    expect(await publishedSchema("tablets")).toBeNull();
  });
});
