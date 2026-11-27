import "server-only";
import { eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/server/db";
import { authThrottle } from "./schema";

type Rule = { limit: number; lockMs: number };
type State = { failures: number; lockedUntil: Date | null };

const MINUTE_MS = 60 * 1000;
export const EMAIL_RULE: Rule = { limit: 5, lockMs: 15 * MINUTE_MS };
export const IP_RULE: Rule = { limit: 30, lockMs: 60 * MINUTE_MS };
export const SIGN_UP_RULE: Rule = { limit: 10, lockMs: 60 * MINUTE_MS };

const ip = z.union([z.ipv4(), z.ipv6()]);

// Counts the attempt as a failure up front; returns null when the key is locked.
export function chargeAttempt(state: State, rule: Rule, now: Date): State | null {
  if (state.lockedUntil && state.lockedUntil > now) return null;
  const failures = state.lockedUntil ? 1 : state.failures + 1;
  return { failures, lockedUntil: failures >= rule.limit ? new Date(now.getTime() + rule.lockMs) : null };
}

// Charged before the password check so that parallel guesses cannot all slip past a lock that is not yet written.
export async function takeAttempt(key: string, rule: Rule): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.insert(authThrottle).values({ key }).onConflictDoNothing();
    const [row] = await tx.select().from(authThrottle).where(eq(authThrottle.key, key)).for("update");
    const next = chargeAttempt(row, rule, new Date());
    if (next) await tx.update(authThrottle).set(next).where(eq(authThrottle.key, key));
    return next !== null;
  });
}

// A lock can only have come from this attempt's own charge, since a locked key refuses the attempt.
export async function refundAttempt(key: string): Promise<void> {
  await db
    .update(authThrottle)
    .set({ failures: sql`greatest(${authThrottle.failures} - 1, 0)`, lockedUntil: null })
    .where(eq(authThrottle.key, key));
}

export async function clearAttempts(key: string): Promise<void> {
  await db.delete(authThrottle).where(eq(authThrottle.key, key));
}

export async function clientIp(): Promise<string> {
  const parsed = ip.safeParse((await headers()).get("x-forwarded-for")?.split(",")[0].trim());
  return parsed.success ? parsed.data : "unknown";
}
