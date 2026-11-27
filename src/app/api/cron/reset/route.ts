import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { resetDemo } from "../../../../../seed/seed";

export const dynamic = "force-dynamic";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

export async function GET(request: Request) {
  const secret = env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(digest(given), digest(`Bearer ${secret}`))) {
    return new Response(null, { status: 401 });
  }
  await resetDemo();
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
