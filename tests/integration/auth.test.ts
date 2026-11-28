import { randomInt, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/server/db";
import { signIn, signOut, signUp } from "@/server/auth/actions";
import { sessions, users } from "@/server/auth/schema";
import { createSession, hashToken, validateSessionToken } from "@/server/auth/session";

const request = vi.hoisted(() => ({ cookies: new Map<string, string>(), ip: "" }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (request.cookies.has(name) ? { name, value: request.cookies.get(name) } : undefined),
    set: (name: string, value: string, options: { maxAge?: number }) =>
      options.maxAge === 0 ? request.cookies.delete(name) : request.cookies.set(name, value),
  }),
  headers: async () => new Headers({ "x-forwarded-for": `${request.ip}, 10.0.0.1` }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`);
  },
}));

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

const password = "a long enough password";
let email: string;

beforeEach(() => {
  request.cookies.clear();
  request.ip = `198.18.${randomInt(256)}.${randomInt(256)}`;
  email = `seller-${randomUUID()}@example.com`;
});

async function signUpSeller() {
  await expect(signUp(null, form({ email, displayName: "Asha", password, next: "/sell" }))).rejects.toThrow(
    "redirect /sell",
  );
}

describe("accounts", () => {
  it("signs up a seller, stores a lowercase email and starts a session", async () => {
    email = email.toUpperCase();
    await signUpSeller();
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase()));
    expect(user).toMatchObject({ role: "seller", displayName: "Asha" });
    expect(user.passwordHash).not.toContain(password);
    expect(await validateSessionToken(request.cookies.get("__Host-session") ?? "")).toMatchObject({ id: user.id });
  });

  it("refuses a second account with the same email", async () => {
    await signUpSeller();
    const state = await signUp(null, form({ email, displayName: "Ravi", password }));
    expect(state?.error).toBe("An account with this email already exists");
  });

  it("signs in with the right password and replaces the previous session", async () => {
    await signUpSeller();
    const first = request.cookies.get("__Host-session") ?? "";
    await expect(signIn(null, form({ email, password, next: "https://evil.example/" }))).rejects.toThrow(
      /^redirect \/$/,
    );
    const second = request.cookies.get("__Host-session") ?? "";
    expect(second).not.toBe(first);
    expect(await validateSessionToken(first)).toBeNull();
    expect(await validateSessionToken(second)).not.toBeNull();
  });

  it("gives the same message for a wrong password and an unknown email", async () => {
    await signUpSeller();
    const wrong = await signIn(null, form({ email, password: "not the password" }));
    const unknown = await signIn(null, form({ email: `nobody-${randomUUID()}@example.com`, password }));
    expect(wrong?.error).toBe("Email or password is incorrect");
    expect(unknown?.error).toBe("Email or password is incorrect");
  });

  it("locks the email after five failures from one address, even for the right password", { timeout: 30_000 }, async () => {
    await signUpSeller();
    for (let i = 0; i < 5; i++) {
      expect((await signIn(null, form({ email, password: "not the password" })))?.error).toBe(
        "Email or password is incorrect",
      );
    }
    expect((await signIn(null, form({ email, password })))?.error).toBe("Too many attempts. Try again later.");
    request.ip = "198.19.0.1";
    await expect(signIn(null, form({ email, password }))).rejects.toThrow(/^redirect \/$/);
  });

  it("rejects an expired session", async () => {
    await signUpSeller();
    const [user] = await db.select().from(users).where(eq(users.email, email));
    const { token } = await createSession(user.id, "seller");
    await db.update(sessions).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(sessions.id, hashToken(token)));
    expect(await validateSessionToken(token)).toBeNull();
  });

  it("does not extend a session when it is used", async () => {
    await signUpSeller();
    const [user] = await db.select().from(users).where(eq(users.email, email));
    const { token } = await createSession(user.id, "seller");
    const expiresAt = new Date(Date.now() + 60_000);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.id, hashToken(token)));
    expect((await validateSessionToken(token))?.email).toBe(email);
    const [row] = await db.select().from(sessions).where(eq(sessions.id, hashToken(token)));
    expect(row.expiresAt).toEqual(expiresAt);
  });

  it("deletes the session row and clears the cookie on sign-out", async () => {
    await signUpSeller();
    const token = request.cookies.get("__Host-session") ?? "";
    await expect(signOut()).rejects.toThrow(/^redirect \/$/);
    expect(request.cookies.has("__Host-session")).toBe(false);
    expect(await db.select().from(sessions).where(eq(sessions.id, hashToken(token)))).toEqual([]);
  });
});
