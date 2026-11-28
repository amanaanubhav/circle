import type { NextRequest } from "next/server";
import { apiError, notFoundResponse } from "@/app/api/v1/errors";
import { getCurrentUser } from "@/server/auth/current-user";
import { clientIp, LISTING_RULE, takeAttempt } from "@/server/auth/throttle";
import { activeCategories, SLUG } from "@/server/catalog";
import { CURSOR, listActiveListings } from "@/server/listings";
import { createListing, parseCreateListing } from "@/server/listings/create";

const MAX_BODY_BYTES = 32 * 1024;

export async function GET(request: NextRequest) {
  const category = request.nextUrl.searchParams.get("category") ?? undefined;
  const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;
  if ((category !== undefined && !SLUG.test(category)) || (cursor !== undefined && !CURSOR.test(cursor))) {
    return apiError(400, "invalid_request", "The category or cursor is not valid.");
  }
  if (category !== undefined && !(await activeCategories()).some((c) => c.slug === category)) return notFoundResponse();
  return Response.json(await listActiveListings({ category, cursor }));
}

async function readBody(request: NextRequest): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(read.value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin !== null && URL.parse(origin)?.host !== request.headers.get("host")) {
    return apiError(403, "forbidden", "Requests must come from this site.");
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return apiError(415, "unsupported_type", "Send the listing as application/json.");
  }
  const user = await getCurrentUser();
  if (!user) return apiError(401, "unauthorized", "Sign in to publish a listing.");
  if (!(await takeAttempt(`listing:${await clientIp()}`, LISTING_RULE))) {
    return apiError(429, "rate_limited", "Too many listings have come from this network today. Try again tomorrow.");
  }

  const text = await readBody(request);
  if (text === null) return apiError(413, "too_large", "The request is too large.");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return apiError(400, "invalid_request", "The request body is not valid JSON.");
  }

  const parsed = parseCreateListing(body);
  const result = parsed.ok ? await createListing(parsed.input, user.id) : parsed;
  if (!result.ok) return Response.json(result.error, { status: result.status });
  return Response.json({ number: result.number, url: `/l/${result.number}` }, { status: 201 });
}
