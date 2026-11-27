import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/server/db";
import { sessions, users } from "./schema";

export type Role = (typeof users.$inferSelect)["role"];
export type SessionUser = { id: number; email: string; displayName: string; role: Role };

export const SESSION_COOKIE = "__Host-session";

const DAY_MS = 24 * 60 * 60 * 1000;
export const SESSION_LIFETIME_MS: Record<Role, number> = { seller: 30 * DAY_MS, admin: DAY_MS / 2 };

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
  const id = hashToken(token);
  const [row] = await db
    .select({
      user: { id: users.id, email: users.email, displayName: users.displayName, role: users.role },
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, id), gt(sessions.expiresAt, new Date())));
  if (!row) return null;

  const lifetime = SESSION_LIFETIME_MS[row.user.role];
  if (row.user.role === "seller" && row.expiresAt.getTime() - Date.now() < lifetime / 2) {
    await db.update(sessions).set({ expiresAt: new Date(Date.now() + lifetime) }).where(eq(sessions.id, id));
  }
  return row.user;
}

export async function invalidateSession(token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.id, hashToken(token)));
}

export async function invalidateUserSessions(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}
