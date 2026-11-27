import "server-only";
import { z } from "zod";

export const env = z
  .object({
    DATABASE_URL: z.url(),
    CRON_SECRET: z.string().optional(),
  })
  .parse(process.env);
