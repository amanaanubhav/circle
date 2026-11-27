import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/server/env";

export const db = drizzle(new Pool({ connectionString: env.DATABASE_URL }));
