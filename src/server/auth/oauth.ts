import "server-only";
import { createHmac } from "node:crypto";
import { decodeIdToken, Facebook, generateCodeVerifier, generateState, Google } from "arctic";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { oauthAccounts, sessions, users } from "./schema";
import { cookieOptions, type Role } from "./session";

export type Provider = (typeof oauthAccounts.$inferSelect)["provider"];

export type Profile = {
  provider: Provider;
  providerUserId: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
};

export type OAuthOutcome = { user: { id: number; role: Role } } | { error: "no-email" | "use-password" };

const keys: Record<Provider, { id?: string; secret?: string }> = {
  google: { id: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET },
  facebook: { id: env.FACEBOOK_CLIENT_ID, secret: env.FACEBOOK_CLIENT_SECRET },
};

export const FLOW_COOKIES = {
  state: "__Host-oauth-state",
  verifier: "__Host-oauth-verifier",
  next: "__Host-oauth-next",
} as const;

export const flowCookieOptions = { ...cookieOptions, maxAge: 10 * 60 } as const;

export function enabledProviders(): Provider[] {
  return (Object.keys(keys) as Provider[]).filter((provider) => keys[provider].id && keys[provider].secret);
}

export function isEnabledProvider(value: string): value is Provider {
  return (enabledProviders() as string[]).includes(value);
}

export function callbackUrl(requestUrl: string, provider: Provider): string {
  return new URL(`/auth/${provider}/callback`, requestUrl).href;
}

function google(redirectUri: string) {
  return new Google(keys.google.id ?? "", keys.google.secret ?? "", redirectUri);
}

function facebook(redirectUri: string) {
  return new Facebook(keys.facebook.id ?? "", keys.facebook.secret ?? "", redirectUri);
}

export function authorization(provider: Provider, redirectUri: string) {
  const state = generateState();
  if (provider === "google") {
    const verifier = generateCodeVerifier();
    const url = google(redirectUri).createAuthorizationURL(state, verifier, ["openid", "email", "profile"]);
    return { url, state, verifier };
  }
  return { url: facebook(redirectUri).createAuthorizationURL(state, ["email", "public_profile"]), state, verifier: null };
}

const googleClaims = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  sub: z.string().min(1).max(255),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
});

const facebookProfile = z.object({
  id: z.string().min(1).max(255),
  email: z.string().optional(),
  name: z.string().optional(),
});

export async function fetchProfile(provider: Provider, redirectUri: string, code: string, verifier: string | null): Promise<Profile> {
  if (provider === "google") {
    if (!verifier) throw new Error("The Google sign-in has no code verifier");
    const tokens = await google(redirectUri).validateAuthorizationCode(code, verifier);
    // The token comes straight from Google's token endpoint over TLS, so its signature needs no second check.
    const claims = googleClaims.parse(decodeIdToken(tokens.idToken()));
    if (claims.aud !== keys.google.id) throw new Error("The Google ID token is for another client");
    return {
      provider,
      providerUserId: claims.sub,
      email: claims.email ?? null,
      emailVerified: claims.email_verified === true,
      name: claims.name ?? null,
    };
  }

  const token = (await facebook(redirectUri).validateAuthorizationCode(code)).accessToken();
  const url = new URL("https://graph.facebook.com/me");
  url.searchParams.set("fields", "id,name,email");
  url.searchParams.set("access_token", token);
  url.searchParams.set("appsecret_proof", createHmac("sha256", keys.facebook.secret ?? "").update(token).digest("hex"));
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`Facebook answered ${response.status}`);
  const profile = facebookProfile.parse(await response.json());
  // Facebook does not say whether the address was confirmed, so it never joins an existing account.
  return { provider, providerUserId: profile.id, email: profile.email ?? null, emailVerified: false, name: profile.name ?? null };
}

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

export function displayName(name: string | null, address: string): string {
  for (const candidate of [name, address.split("@")[0]]) {
    const clipped = [...(candidate ?? "").trim()].slice(0, 40).join("").trim();
    if ([...clipped].length >= 2) return clipped;
  }
  return "Circle seller";
}

export async function oauthUser(profile: Profile): Promise<OAuthOutcome> {
  return db.transaction(async (tx) => {
    const [linked] = await tx
      .select({ id: users.id, role: users.role })
      .from(oauthAccounts)
      .innerJoin(users, eq(users.id, oauthAccounts.userId))
      .where(and(eq(oauthAccounts.provider, profile.provider), eq(oauthAccounts.providerUserId, profile.providerUserId)));
    if (linked) return { user: linked };

    const address = email.safeParse(profile.email);
    if (!address.success) return { error: "no-email" };

    let [user] = await tx.select({ id: users.id, role: users.role }).from(users).where(eq(users.email, address.data));
    if (user) {
      // Joining by email hands the account to whoever holds that address at the provider.
      if (!profile.emailVerified || user.role === "admin") return { error: "use-password" };
      // Sign-up never proved the address, so a password or session someone else set up first must not survive.
      await tx.update(users).set({ passwordHash: null }).where(eq(users.id, user.id));
      await tx.delete(sessions).where(eq(sessions.userId, user.id));
    } else {
      [user] = await tx
        .insert(users)
        .values({ email: address.data, displayName: displayName(profile.name, address.data), passwordHash: null })
        .returning({ id: users.id, role: users.role });
    }
    await tx.insert(oauthAccounts).values({ provider: profile.provider, providerUserId: profile.providerUserId, userId: user.id });
    return { user };
  });
}
