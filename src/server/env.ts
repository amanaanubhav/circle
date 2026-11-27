import "server-only";
import { z } from "zod";

export const env = z
  .object({
    DATABASE_URL: z.url(),
    ADMIN_PASSCODE: z.string().optional(),
    SESSION_SECRET: z.string().optional(),
    CRON_SECRET: z.string().optional(),
  })
  .parse(process.env);
