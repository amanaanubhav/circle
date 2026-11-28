"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { safeNextPath } from "./current-user";
import { hashPassword, verifyPassword } from "./password";
import { users } from "./schema";
import { createSession, invalidateSession, SESSION_COOKIE, type Role } from "./session";
import { clearAttempts, clientIp, EMAIL_RULE, IP_RULE, refundAttempt, SIGN_UP_RULE, takeAttempt } from "./throttle";

export type AuthState = { error: string; email: string; displayName?: string } | null;

const INCORRECT = "Email or password is incorrect";
const TOO_MANY = "Too many attempts. Try again later.";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid email address"));

const signInSchema = z.object({ email, password: z.string().min(1).max(128) });

const signUpSchema = z
  .object({
    email,
    displayName: z
      .string()
      .trim()
      .refine((name) => [...name].length >= 2 && [...name].length <= 40, "Use 2 to 40 characters for your name"),
    password: z.string().min(10, "Use at least 10 characters").max(128, "Use at most 128 characters"),
  })
  .refine((form) => form.password.trim().toLowerCase() !== form.email, {
    message: "Your password cannot be your email address",
    path: ["password"],
  });

const cookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
} as const;

function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

async function startSession(userId: number, role: Role) {
  const jar = await cookies();
  const previous = jar.get(SESSION_COOKIE)?.value;
  if (previous) await invalidateSession(previous);
  const { token, expiresAt } = await createSession(userId, role);
  jar.set(SESSION_COOKIE, token, { ...cookieOptions, expires: expiresAt });
}

export async function signIn(_state: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = signInSchema.safeParse({ email: field(formData, "email"), password: field(formData, "password") });
  if (!parsed.success) return { error: INCORRECT, email: field(formData, "email") };
  const { email, password } = parsed.data;

  const ip = await clientIp();
  // The demo emails are public, so a count per email alone would let anyone lock those accounts.
  const emailKey = `email:${email}:${ip}`;
  const ipKey = `ip:${ip}`;
  if (!(await takeAttempt(ipKey, IP_RULE)) || !(await takeAttempt(emailKey, EMAIL_RULE))) {
    return { error: TOO_MANY, email };
  }

  const [user] = await db
    .select({ id: users.id, role: users.role, passwordHash: users.passwordHash })
    .from(users)
    .where(eq(users.email, email));
  const valid = await verifyPassword(password, user?.passwordHash);
  if (!valid || !user) return { error: INCORRECT, email };

  await Promise.all([clearAttempts(emailKey), refundAttempt(ipKey)]);
  await startSession(user.id, user.role);
  redirect(safeNextPath(field(formData, "next")));
}

export async function signUp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const input = { email: field(formData, "email"), displayName: field(formData, "displayName") };
  const parsed = signUpSchema.safeParse({ ...input, password: field(formData, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...input };

  if (!(await takeAttempt(`sign-up:${await clientIp()}`, SIGN_UP_RULE))) return { error: TOO_MANY, ...input };

  const { email, displayName, password } = parsed.data;
  const [user] = await db
    .insert(users)
    .values({ email, displayName, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id, role: users.role });
  if (!user) return { error: "An account with this email already exists", ...input };

  await startSession(user.id, user.role);
  redirect(safeNextPath(field(formData, "next")));
}

export async function signOut(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await invalidateSession(token);
  // delete(name) omits Secure, and a browser ignores a __Host- cookie set without it.
  jar.set(SESSION_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  redirect("/");
}
