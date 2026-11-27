import { asc, count, eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { users } from "@/server/auth/schema";
import { db } from "@/server/db";
import { categories, categoryVersions, listings as listingRows } from "@/server/db/schema";
import { listings } from "../../seed/data/listings";
import { sellers } from "../../seed/data/sellers";
import { story } from "../../seed/data/story";

vi.hoisted(() => {
  process.env.CRON_SECRET = "test-cron-secret";
  process.env.ADMIN_EMAIL = "admin@example.test";
  process.env.ADMIN_PASSWORD = "test admin password";
  process.env.SEED_SELLER_PASSWORD = "test seller password";
});

async function reset(authorization?: string) {
  const { GET } = await import("@/app/api/cron/reset/route");
  const headers: Record<string, string> = authorization ? { authorization } : {};
  return GET(new Request("http://localhost/api/cron/reset", { headers }));
}

describe("nightly reset", () => {
  it("refuses a request without the right bearer secret", async () => {
    expect((await reset()).status).toBe(401);
    expect((await reset("Bearer wrong")).status).toBe(401);
    expect((await reset("test-cron-secret")).status).toBe(401);
  });

  it("refuses every request when no secret is configured", async () => {
    vi.resetModules();
    vi.stubEnv("CRON_SECRET", "");
    expect((await reset("Bearer ")).status).toBe(401);
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("puts back exactly the seed", { timeout: 60_000 }, async () => {
    expect((await reset("Bearer test-cron-secret")).status).toBe(200);
    await db
      .update(listingRows)
      .set({ title: "Changed by a visitor", status: "removed" })
      .where(eq(listingRows.number, listings[0].number));
    await db.insert(users).values({ email: "visitor@example.test", displayName: "Visitor", passwordHash: "x" });
    expect((await reset("Bearer test-cron-secret")).status).toBe(200);

    const emails = (await db.select({ email: users.email }).from(users)).map((user) => user.email).sort();
    expect(emails).toEqual(["admin@example.test", ...sellers.map((seller) => seller.email)].sort());

    const rows = await db
      .select({ number: listingRows.number, title: listingRows.title, status: listingRows.status })
      .from(listingRows)
      .orderBy(asc(listingRows.number));
    const expected = listings
      .map(({ number, title }) => ({ number, title, status: "active" }))
      .sort((a, b) => a.number - b.number);
    expect(rows).toEqual(expected);

    const versions = await db
      .select({ slug: categories.slug, count: count(categoryVersions.id) })
      .from(categories)
      .leftJoin(categoryVersions, eq(categoryVersions.categoryId, categories.id))
      .groupBy(categories.slug);
    const published: Record<string, number> = {};
    for (const step of story) {
      if (step.action === "draft") published[step.category] ??= 0;
      if (step.action === "publish") published[step.category] += 1;
    }
    expect(Object.fromEntries(versions.map((v) => [v.slug, v.count]))).toEqual(published);
  });
});
