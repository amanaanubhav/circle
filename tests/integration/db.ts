import { Pool } from "pg";

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export async function resetTables() {
  await pool.query("select reset_demo()");
}

export async function createPublishedCategory(slug: string) {
  const category = await pool.query<{ id: string }>(
    "insert into categories (slug, name, status) values ($1, $1, 'active') returning id",
    [slug],
  );
  const categoryId = category.rows[0].id;
  const version = await pool.query<{ id: string }>(
    `insert into category_versions (category_id, version, checksum, schema)
     values ($1, 1, repeat('a', 64), '{"fields": []}') returning id`,
    [categoryId],
  );
  return { categoryId, versionId: version.rows[0].id };
}
