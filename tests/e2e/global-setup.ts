import { execSync } from "node:child_process";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { testEnv } from "./test-env";

export default async function globalSetup() {
  const server = new Client({ connectionString: process.env.DATABASE_URL });
  await server.connect();
  const { rowCount } = await server.query("select 1 from pg_database where datname = 'circle_e2e'");
  if (rowCount === 0) await server.query("create database circle_e2e");
  await server.end();

  const client = new Client({ connectionString: testEnv.DATABASE_URL });
  await client.connect();
  await migrate(drizzle({ client }), { migrationsFolder: "drizzle" });
  await client.end();

  execSync("pnpm exec tsx --tsconfig seed/tsconfig.json seed/run.ts", {
    env: { ...process.env, ...testEnv },
    stdio: "inherit",
  });
}
