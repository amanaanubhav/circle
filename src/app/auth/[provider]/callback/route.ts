import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/server/auth/current-user";
import { callbackUrl, fetchProfile, FLOW_COOKIES, isEnabledProvider, oauthUser, type Profile } from "@/server/auth/oauth";
import { cookieOptions, startSession } from "@/server/auth/session";
import { clientIp, IP_RULE, takeAttempt } from "@/server/auth/throttle";

export async function GET(request: NextRequest, ctx: RouteContext<"/auth/[provider]/callback">) {
  const { provider } = await ctx.params;
  if (!isEnabledProvider(provider)) return new Response(null, { status: 404 });

  const expected = request.cookies.get(FLOW_COOKIES.state)?.value;
  const verifier = request.cookies.get(FLOW_COOKIES.verifier)?.value ?? null;
  const next = safeNextPath(request.cookies.get(FLOW_COOKIES.next)?.value);
  const go = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    for (const name of Object.values(FLOW_COOKIES)) response.cookies.set(name, "", { ...cookieOptions, maxAge: 0 });
    return response;
  };
  const fail = (reason: string) => go(`/sign-in?error=${reason}&next=${encodeURIComponent(next)}`);

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!code || !state || !expected || state !== expected) return fail("oauth");
  if (!(await takeAttempt(`ip:${await clientIp()}`, IP_RULE))) return fail("too-many");

  let profile: Profile;
  try {
    profile = await fetchProfile(provider, callbackUrl(request.url, provider), code, verifier);
  } catch {
    return fail("oauth");
  }
  const outcome = await oauthUser(profile).catch(() => ({ error: "oauth" as const }));
  if ("error" in outcome) return fail(outcome.error);

  await startSession(outcome.user.id, outcome.user.role);
  return go(next);
}
