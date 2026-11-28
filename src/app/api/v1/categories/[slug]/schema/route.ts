import type { NextRequest } from "next/server";
import { publishedSchema, SLUG } from "@/server/catalog";
import { notFoundResponse } from "@/app/api/v1/errors";

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/v1/categories/[slug]/schema">) {
  const { slug } = await ctx.params;
  const schema = SLUG.test(slug) && slug.length <= 60 ? await publishedSchema(slug) : null;
  return schema ? Response.json(schema) : notFoundResponse();
}
