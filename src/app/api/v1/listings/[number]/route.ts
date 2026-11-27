import type { NextRequest } from "next/server";
import { notFound } from "@/app/api/v1/errors";
import { getListing } from "@/server/listings";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/v1/listings/[number]">) {
  const { number } = await ctx.params;
  const listing = /^[1-9][0-9]{5}$/.test(number) ? await getListing(Number(number)) : null;
  return listing ? Response.json(listing) : notFound();
}
