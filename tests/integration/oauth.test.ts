import { eq } from "drizzle-orm";
import { NextRequest, type NextResponse } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/auth/[provider]/callback/route";
import { GET as start } from "@/app/auth/[provider]/route";
import { displayName, FLOW_COOKIES, oauthUser, type Profile } from "@/server/auth/oauth";
import { oauthAccounts, sessions, users } from "@/server/auth/schema";
import { db } from "@/server/db";
import { pool, resetTables } from "./db";

vi.hoisted(() => {
  process.env.GOOGLE_CLIENT_ID = "test-google-client";
  process.env.GOOGLE_CLIENT_SECRET = "test-google-secret";
});

beforeEach(resetTables);
afterAll(() => pool.end());

const google = (overrides: Partial<Profile> = {}): Profile => ({
  provider: "google",
  providerUserId: "google-1",
  email: "new.person@example.test",
  emailVerified: true,
  name: "New Person",
  ...overrides,
});

async function existing(email: string, role: "seller" | "admin" = "seller") {
  const [row] = await db
    .insert(users)
    .values({ email, displayName: "Existing", passwordHash: "x", role })
    .returning({ id: users.id });
  return row.id;
}

const params = (provider: string) => ({ params: Promise.resolve({ provider }) });

describe("oauth accounts", () => {
  it("creates a seller with no password the first time", async () => {
    const outcome = await oauthUser(google({ email: "New.Person@Example.test" }));
    expect(outcome).toMatchObject({ user: { role: "seller" } });
    const [row] = await db.select().from(users).where(eq(users.email, "new.person@example.test"));
    expect(row).toMatchObject({ displayName: "New Person", passwordHash: null, role: "seller" });
  });

  it("signs the same person in to the same account next time", async () => {
    const first = await oauthUser(google());
    const second = await oauthUser(google({ email: "changed@example.test" }));
    expect(second).toEqual(first);
    expect(await db.select().from(oauthAccounts)).toHaveLength(1);
  });

  it("joins an existing seller when Google has verified the address", async () => {
    const id = await existing("seller@example.test");
    expect(await oauthUser(google({ email: "seller@example.test" }))).toEqual({ user: { id, role: "seller" } });
  });

  it("locks out whoever signed up with the address before its owner arrived through Google", async () => {
    const id = await existing("seller@example.test");
    await db.insert(sessions).values({ id: "a".repeat(64), userId: id, expiresAt: new Date(Date.now() + 60 * 60 * 1000) });
    await oauthUser(google({ email: "seller@example.test" }));
    const [row] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, id));
    expect(row.passwordHash).toBeNull();
    expect(await db.select().from(sessions).where(eq(sessions.userId, id))).toEqual([]);
  });

  it("does not join an existing account by an address nobody vouched for", async () => {
    await existing("seller@example.test");
    const facebook = google({ provider: "facebook", email: "seller@example.test", emailVerified: false });
    expect(await oauthUser(facebook)).toEqual({ error: "use-password" });
    expect(await db.select().from(oauthAccounts)).toHaveLength(0);
  });

  it("never joins an admin account", async () => {
    await existing("admin@example.test", "admin");
    expect(await oauthUser(google({ email: "admin@example.test" }))).toEqual({ error: "use-password" });
  });

  it("needs an email address to create an account", async () => {
    expect(await oauthUser(google({ email: null }))).toEqual({ error: "no-email" });
    expect(await oauthUser(google({ email: "not an address" }))).toEqual({ error: "no-email" });
    expect(await db.select().from(users)).toHaveLength(0);
  });

  it("fits the name into what the users table allows", () => {
    expect(displayName("A".repeat(60), "x@example.test")).toBe("A".repeat(40));
    expect(displayName(" ", "deepa@example.test")).toBe("deepa");
    expect(displayName(null, "d@example.test")).toBe("Circle seller");
  });
});

describe("oauth routes", () => {
  it("sends the browser to Google with a state and a code challenge it can check later", async () => {
    const response = (await start(new NextRequest("http://localhost/auth/google?next=/sell"), params("google"))) as NextResponse;
    const location = new URL(response.headers.get("location") ?? "");
    expect(location.origin + location.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(location.searchParams.get("redirect_uri")).toBe("http://localhost/auth/google/callback");
    expect(location.searchParams.get("code_challenge_method")).toBe("S256");
    const cookies = response.cookies;
    expect(cookies.get(FLOW_COOKIES.state)?.value).toBe(location.searchParams.get("state"));
    expect(cookies.get(FLOW_COOKIES.verifier)?.value).toMatch(/.{43,}/);
    expect(cookies.get(FLOW_COOKIES.next)).toMatchObject({ value: "/sell", httpOnly: true, secure: true, sameSite: "lax" });
  });

  it("refuses a callback whose state does not match the cookie", async () => {
    const request = new NextRequest("http://localhost/auth/google/callback?code=abc&state=forged", {
      headers: { cookie: `${FLOW_COOKIES.state}=real; ${FLOW_COOKIES.next}=/sell` },
    });
    const response = (await callback(request, params("google"))) as NextResponse;
    expect(response.headers.get("location")).toBe("http://localhost/sign-in?error=oauth&next=%2Fsell");
    expect(response.cookies.get(FLOW_COOKIES.state)?.value).toBe("");
  });

  it("refuses a callback with no state cookie at all", async () => {
    const request = new NextRequest("http://localhost/auth/google/callback?code=abc&state=anything");
    const response = await callback(request, params("google"));
    expect(response.headers.get("location")).toBe("http://localhost/sign-in?error=oauth&next=%2F");
  });

  it("answers 404 for a provider that is not set up", async () => {
    expect((await start(new NextRequest("http://localhost/auth/facebook"), params("facebook"))).status).toBe(404);
    expect((await start(new NextRequest("http://localhost/auth/github"), params("github"))).status).toBe(404);
  });
});
