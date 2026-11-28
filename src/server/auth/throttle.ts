import "server-only";
import { eq } from "drizzle-orm";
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
// Accounts are free, so the per-seller cap alone would let one address fill the total listing cap.
export const LISTING_RULE: Rule = { limit: 20, lockMs: 24 * 60 * MINUTE_MS };

const ip = z.union([z.ipv4(), z.ipv6()]);

// null means the key is locked.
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

export async function clearAttempts(key: string): Promise<void> {
  await db.delete(authThrottle).where(eq(authThrottle.key, key));
}

// A proxy appends the address it saw, so only the last entry is not the client's to choose.
export async function clientIp(): Promise<string> {
  const parsed = ip.safeParse((await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim());
  return parsed.success ? parsed.data : "unknown";
}
