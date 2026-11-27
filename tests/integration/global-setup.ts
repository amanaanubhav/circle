import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

export async function setup() {
  process.loadEnvFile();
  const url = new URL(process.env.DATABASE_URL ?? "");

  const admin = new Client({ connectionString: url.href });
  await admin.connect();
  const { rowCount } = await admin.query("select 1 from pg_database where datname = 'circle_test'");
  if (rowCount === 0) await admin.query("create database circle_test");
  await admin.end();

  url.pathname = "/circle_test";
  const client = new Client({ connectionString: url.href });
  await client.connect();
  await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
  await client.end();

  process.env.DATABASE_URL = url.href;
}
