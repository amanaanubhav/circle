import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createPublishedCategory, pool, resetTables } from "./db";

beforeEach(resetTables);
afterAll(() => pool.end());

async function insertListing(categoryId: string, versionId: string, attributes: object = {}) {
  const seller = await pool.query<{ id: string }>(
    `insert into users (email, display_name, password_hash) values ('seller@example.com', 'Seller', 'x')
     on conflict (email) do update set display_name = excluded.display_name returning id`,
  );
  return pool.query(
    `insert into listings (number, category_id, version_id, seller_id, title, price_paise, condition,
       locality, pin_code, attributes, client_key_hash)
     values (482193, $1, $2, $3, 'iPhone 13, 128 GB', 3500000, 'like-new', 'Indiranagar', '560038', $4,
       repeat('b', 64))`,
    [categoryId, versionId, seller.rows[0].id, attributes],
  );
}

describe("category versions", () => {
  it("rejects an update", async () => {
    const { versionId } = await createPublishedCategory("phones");
    await expect(
      pool.query("update category_versions set note = 'edited' where id = $1", [versionId]),
    ).rejects.toThrow("category_versions is insert-only");
  });

  it("rejects a delete", async () => {
    const { versionId } = await createPublishedCategory("phones");
    await expect(pool.query("delete from category_versions where id = $1", [versionId])).rejects.toThrow(
      "category_versions is insert-only",
    );
  });
});

describe("fields", () => {
  async function createStorageField() {
    await pool.query(
      `insert into fields (key, label, type, kind, config)
       values ('storage', 'Storage', 'number', 'number', '{"unit": "GB", "integer": true}')`,
    );
  }

  it("allows a label change", async () => {
    await createStorageField();
    await pool.query("update fields set label = 'Storage size' where key = 'storage'");
  });

  it("rejects a key change", async () => {
    await createStorageField();
    await expect(pool.query("update fields set key = 'capacity' where key = 'storage'")).rejects.toThrow(
      "cannot change its key",
    );
  });

  it("rejects a unit change", async () => {
    await createStorageField();
    await expect(
      pool.query(`update fields set config = '{"unit": "TB", "integer": true}' where key = 'storage'`),
    ).rejects.toThrow("cannot change its key");
  });

  it("rejects keys outside the pattern", async () => {
    for (const key of ["Brand", "__proto__", "9lives", "screen-size", "a".repeat(41)]) {
      await expect(
        pool.query("insert into fields (key, label, type, kind) values ($1, 'Label', 'text', 'string')", [key]),
      ).rejects.toMatchObject({ code: "23514", constraint: "fields_key_check" });
    }
  });

  it("rejects a type with the wrong kind", async () => {
    await expect(
      pool.query("insert into fields (key, label, type, kind) values ('brand', 'Brand', 'select', 'string')"),
    ).rejects.toMatchObject({ code: "23514", constraint: "fields_type_kind_check" });
  });
});

describe("listings", () => {
  it("accepts a listing that pins its own category's version", async () => {
    const { categoryId, versionId } = await createPublishedCategory("phones");
    await insertListing(categoryId, versionId, { storage: 128 });
  });

  it("cannot pin another category's version", async () => {
    const phones = await createPublishedCategory("phones");
    const laptops = await createPublishedCategory("laptops");
    await expect(insertListing(phones.categoryId, laptops.versionId)).rejects.toMatchObject({
      code: "23503",
      constraint: "listings_category_version_fk",
    });
  });

  it("rejects attributes over 16 KB", async () => {
    const { categoryId, versionId } = await createPublishedCategory("phones");
    await expect(insertListing(categoryId, versionId, { notes: "x".repeat(16400) })).rejects.toMatchObject({
      code: "23514",
      constraint: "listings_attributes_check",
    });
  });
});
