import type { NextRequest } from "next/server";
import { notFoundResponse } from "@/app/api/v1/errors";
import { getListing, LISTING_NUMBER } from "@/server/listings";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/v1/listings/[number]">) {
  const { number } = await ctx.params;
  const listing = LISTING_NUMBER.test(number) ? await getListing(Number(number)) : null;
  return listing ? Response.json(listing) : notFoundResponse();
}
