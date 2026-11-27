import { afterAll, beforeEach, expect, it } from "vitest";
import { latestVersion, versionById } from "@/server/db/versions";
import { createPublishedCategory, pool, resetTables } from "./db";

beforeEach(resetTables);
afterAll(() => pool.end());

it("finds the highest version of a category", async () => {
  const { categoryId } = await createPublishedCategory("phones");
  await pool.query(
    "insert into category_versions (category_id, version, checksum, schema) values ($1, 2, repeat('c', 64), '{}')",
    [categoryId],
  );
  expect((await latestVersion(Number(categoryId)))?.version).toBe(2);
});

it("returns undefined for a category with no versions", async () => {
  expect(await latestVersion(999)).toBeUndefined();
});

it("finds a version by id", async () => {
  const { categoryId, versionId } = await createPublishedCategory("phones");
  expect(await versionById(Number(versionId))).toMatchObject({ categoryId: Number(categoryId), version: 1 });
});
