import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/server/auth/current-user";
import { authorization, callbackUrl, FLOW_COOKIES, flowCookieOptions, isEnabledProvider } from "@/server/auth/oauth";

export async function GET(request: NextRequest, ctx: RouteContext<"/auth/[provider]">) {
  const { provider } = await ctx.params;
  if (!isEnabledProvider(provider)) return new Response(null, { status: 404 });

  const { url, state, verifier } = authorization(provider, callbackUrl(request.url, provider));
  const response = NextResponse.redirect(url);
  response.cookies.set(FLOW_COOKIES.state, state, flowCookieOptions);
  if (verifier) response.cookies.set(FLOW_COOKIES.verifier, verifier, flowCookieOptions);
  response.cookies.set(FLOW_COOKIES.next, safeNextPath(request.nextUrl.searchParams.get("next")), flowCookieOptions);
  return response;
}
