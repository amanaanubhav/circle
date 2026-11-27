import { afterAll, beforeEach, expect, it } from "vitest";
import { createPublishedCategory, pool, resetTables } from "./db";

beforeEach(resetTables);
afterAll(() => pool.end());

async function asRuntime(text: string) {
  const client = await pool.connect();
  try {
    await client.query("set role app_runtime");
    return await client.query(text);
  } finally {
    client.release(true);
  }
}

it("cannot create a table", async () => {
  await expect(asRuntime("create table extra (id integer)")).rejects.toMatchObject({ code: "42501" });
});

it("cannot delete from category_versions", async () => {
  await createPublishedCategory("phones");
  await expect(asRuntime("delete from category_versions")).rejects.toMatchObject({ code: "42501" });
});

it("cannot truncate a table directly", async () => {
  await expect(asRuntime("truncate categories cascade")).rejects.toMatchObject({ code: "42501" });
});

it("empties every table through reset_demo", async () => {
  await createPublishedCategory("phones");
  await asRuntime("select reset_demo()");
  const { rows } = await pool.query(
    "select (select count(*) from categories) + (select count(*) from category_versions) as total",
  );
  expect(rows[0].total).toBe("0");
});
