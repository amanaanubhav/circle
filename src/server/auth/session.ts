import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/server/db";
import { sessions, users } from "./schema";

export type Role = (typeof users.$inferSelect)["role"];
export type SessionUser = { id: number; email: string; displayName: string; role: Role };

export const SESSION_COOKIE = "__Host-session";

export const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

const HOUR_MS = 60 * 60 * 1000;
const SESSION_LIFETIME_MS: Record<Role, number> = { seller: 30 * 24 * HOUR_MS, admin: 12 * HOUR_MS };

const TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: number, role: Role): Promise<{ token: string; expiresAt: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_LIFETIME_MS[role]);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export async function validateSessionToken(token: string): Promise<SessionUser | null> {
  if (!TOKEN.test(token)) return null;
  const [user] = await db
    .select({ id: users.id, email: users.email, displayName: users.displayName, role: users.role })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, hashToken(token)), gt(sessions.expiresAt, new Date())));
  return user ?? null;
}

export async function invalidateSession(token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

export async function startSession(userId: number, role: Role): Promise<void> {
  const jar = await cookies();
  const previous = jar.get(SESSION_COOKIE)?.value;
  if (previous) await invalidateSession(previous);
  const { token, expiresAt } = await createSession(userId, role);
  jar.set(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt });
}
