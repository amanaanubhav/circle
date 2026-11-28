import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/v1/listings/route";
import { getListing, listActiveListings, yourListings } from "@/server/listings";
import { markSold, removeListing } from "@/server/listings/actions";
import { createListing, parseCreateListing, type CreateListingInput } from "@/server/listings/create";
import { pool, resetTables } from "./db";

const session = vi.hoisted(() => ({ user: null as { id: number } | null }));

vi.mock("next/cache", () => ({ refresh: () => {} }));

vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "198.18.0.1" }) }));

vi.mock("@/server/auth/current-user", () => ({
  getCurrentUser: async () => session.user,
  requireUser: async () => {
    if (!session.user) throw new Error("redirect to sign in");
    return session.user;
  },
}));

const fields = [
  {
    key: "brand",
    label: "Brand",
    type: "select",
    kind: "choice",
    group: "Specifications",
    requirement: "required",
    highlight: true,
    options: [{ value: "apple", label: "Apple" }],
  },
  {
    key: "under_warranty",
    label: "Under warranty",
    type: "boolean",
    kind: "boolean",
    group: "Condition",
    requirement: "required",
    highlight: false,
  },
  {
    key: "warranty_expiry",
    label: "Warranty expiry date",
    type: "date",
    kind: "date",
    group: "Condition",
    requirement: "required",
    highlight: false,
    showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: true }] },
  },
];

const answers = { brand: "apple", under_warranty: false };

let categoryId: number;
let versionId: number;
let sellerId: number;

async function createSeller(name: string) {
  const { rows } = await pool.query<{ id: string }>(
    "insert into users (email, display_name, password_hash) values ($1, $2, 'x') returning id",
    [`${randomUUID()}@example.com`, name],
  );
  return Number(rows[0].id);
}

async function publish(version: number, schemaFields: object[] = fields) {
  const { rows } = await pool.query<{ id: string }>(
    `insert into category_versions (category_id, version, checksum, schema)
     values ($1, $2, repeat('a', 64), $3) returning id`,
    [categoryId, version, { fields: schemaFields }],
  );
  return Number(rows[0].id);
}

function input(overrides: Partial<CreateListingInput> = {}): CreateListingInput {
  return {
    categoryId,
    versionId,
    clientKey: randomUUID().replaceAll("-", ""),
    common: {
      title: "Apple iPhone 13, 128 GB",
      description: "",
      priceRupees: 32000,
      condition: "lightly-used",
      buyerNote: "",
      locality: "Indiranagar",
      city: "Bengaluru",
      pinCode: "560038",
    },
    attributes: answers,
    ...overrides,
  };
}

beforeEach(async () => {
  await resetTables();
  await pool.query("truncate users cascade");
  const { rows } = await pool.query<{ id: string }>(
    "insert into categories (slug, name, status) values ('phones', 'Phones', 'active') returning id",
  );
  categoryId = Number(rows[0].id);
  versionId = await publish(1);
  sellerId = await createSeller("Asha");
  session.user = { id: sellerId };
});
afterAll(() => pool.end());

describe("creating a listing", () => {
  it("stores the listing with its price in paise", async () => {
    const result = await createListing(input(), sellerId);
    expect(result.ok).toBe(true);
    const { rows } = await pool.query("select price_paise, seller_id, attributes from listings");
    expect(rows).toEqual([{ price_paise: "3200000", seller_id: String(sellerId), attributes: answers }]);
  });

  it("rejects an unknown attribute key", async () => {
    const result = await createListing(input({ attributes: { ...answers, colour: "red" } }), sellerId);
    expect(result).toMatchObject({
      status: 422,
      error: { code: "validation_failed", fields: { "attributes.colour": expect.any(String) } },
    });
  });

  it("does not store the value of a hidden field", async () => {
    await createListing(input({ attributes: { ...answers, warranty_expiry: "2030-01-01" } }), sellerId);
    const { rows } = await pool.query("select attributes from listings");
    expect(rows[0].attributes).toEqual(answers);
  });

  it("answers schema_changed with the current version for a stale version", async () => {
    const current = await publish(2);
    const result = await createListing(input(), sellerId);
    expect(result).toMatchObject({ status: 409, error: { code: "schema_changed", currentVersionId: current } });
  });

  it("answers schema_changed when a publish commits while the listing waits for its category", async () => {
    const publisher = await pool.connect();
    try {
      await publisher.query("begin");
      await publisher.query("select id from categories where id = $1 for update", [categoryId]);
      const { rows } = await publisher.query<{ id: string }>(
        `insert into category_versions (category_id, version, checksum, schema)
         values ($1, 2, repeat('a', 64), '{"fields": []}') returning id`,
        [categoryId],
      );
      const created = createListing(input(), sellerId);
      // The create has passed its first version check once it is blocked on the category row.
      const waiting = "select count(*)::int as n from pg_stat_activity where wait_event_type = 'Lock' and datname = current_database()";
      await expect.poll(async () => (await pool.query(waiting)).rows[0].n).toBe(1);
      await publisher.query("commit");
      expect(await created).toMatchObject({ status: 409, error: { code: "schema_changed", currentVersionId: Number(rows[0].id) } });
    } finally {
      publisher.release(true);
    }
  });

  it("returns the same listing when the same client key is sent again", async () => {
    const body = input();
    const [first, second] = await Promise.all([createListing(body, sellerId), createListing(body, sellerId)]);
    expect(first).toEqual(second);
    const { rows } = await pool.query("select count(*)::int as total from listings");
    expect(rows[0].total).toBe(1);
  });

  it("refuses a listing once the total cap is reached", async () => {
    await pool.query(
      `insert into listings (number, category_id, version_id, seller_id, title, price_paise, condition, locality,
         pin_code, client_key_hash)
       select 100000 + i, $1, $2, $3, 'Old listing', 10000, 'like-new', 'Indiranagar', '560038', md5(i::text)
       from generate_series(1, 2000) as i`,
      [categoryId, versionId, sellerId],
    );
    const result = await createListing(input(), sellerId);
    expect(result).toMatchObject({ status: 503, error: { code: "listing_limit_reached" } });
  });

  it("refuses a seller's 21st listing within a day but not another seller's", async () => {
    await pool.query(
      `insert into listings (number, category_id, version_id, seller_id, title, price_paise, condition, locality,
         pin_code, client_key_hash)
       select 100000 + i, $1, $2, $3, 'Old listing', 10000, 'like-new', 'Indiranagar', '560038', md5(i::text)
       from generate_series(1, 20) as i`,
      [categoryId, versionId, sellerId],
    );
    expect(await createListing(input(), sellerId)).toMatchObject({ status: 429, error: { code: "rate_limited" } });
    expect(await createListing(input(), await createSeller("Ravi"))).toMatchObject({ ok: true });
  });

  it("reports common field errors by key in the sell form's words and rejects unexpected keys", () => {
    const body = { ...input(), common: { ...input().common, title: "abc", condition: "" } };
    expect(parseCreateListing(body)).toMatchObject({
      status: 422,
      error: {
        fields: { "common.title": "Title must be at least 5 characters", "common.condition": "Select the overall condition" },
      },
    });
    expect(parseCreateListing({ ...input(), sellerId: 1 })).toMatchObject({ status: 400 });
    expect(parseCreateListing({ ...input(), clientKey: "short" })).toMatchObject({ status: 400 });
  });

  it("counts lengths in characters as Postgres does and refuses NUL characters", () => {
    const withCommon = (common: object) => ({ ...input(), common: { ...input().common, ...common } });
    expect(parseCreateListing(withCommon({ title: "\u{1F4F1}\u{1F4F1}\u{1F4F1}" }))).toMatchObject({
      status: 422,
      error: { fields: { "common.title": expect.any(String) } },
    });
    expect(parseCreateListing(withCommon({ title: "\u{1F4F1}".repeat(80) }))).toMatchObject({ ok: true });
    expect(parseCreateListing(withCommon({ locality: "Indira\u0000nagar" }))).toMatchObject({ status: 400 });
    expect(parseCreateListing({ ...input(), attributes: { brand: "apple\u0000" } })).toMatchObject({ status: 400 });
  });

  it("answers 422 when the details pass JSON.stringify but not the size check in Postgres", async () => {
    const notes = { key: "notes", label: "Notes", type: "textarea", kind: "string", group: "Condition", requirement: "optional", highlight: false };
    versionId = await publish(2, [...fields, notes]);
    const compact = JSON.stringify({ ...answers, notes: "" }).length;
    const attributes = { ...answers, notes: "x".repeat(16_384 - compact) };
    const result = await createListing(input({ versionId, attributes }), sellerId);
    expect(result).toMatchObject({ status: 422, error: { code: "validation_failed", fields: { attributes: expect.any(String) } } });
  });
});

describe("the create endpoint", () => {
  function post(body: string, headers: Record<string, string> = {}) {
    return POST(
      new NextRequest("http://circle.test/api/v1/listings", {
        method: "POST",
        headers: { host: "circle.test", "content-type": "application/json", ...headers },
        body,
      }),
    );
  }

  it("creates a listing and answers with its number and address", async () => {
    const response = await post(JSON.stringify(input()), { origin: "http://circle.test" });
    expect(response.status).toBe(201);
    const { number, url } = await response.json();
    expect(url).toBe(`/l/${number}`);
  });

  it("refuses a request from another origin", async () => {
    const response = await post(JSON.stringify(input()), { origin: "https://evil.example" });
    expect(response.status).toBe(403);
  });

  it("refuses a body that is not JSON by content type", async () => {
    const response = await post(JSON.stringify(input()), { "content-type": "text/plain" });
    expect(response.status).toBe(415);
  });

  it("refuses a body over the size cap", async () => {
    const response = await post(JSON.stringify({ ...input(), padding: "x".repeat(40_000) }));
    expect(await response.json()).toMatchObject({ code: "too_large" });
  });

  it("answers 401 when signed out", async () => {
    session.user = null;
    expect((await post(JSON.stringify(input()))).status).toBe(401);
  });

  it("refuses new listings from an address that has made twenty today", async () => {
    await pool.query("insert into auth_throttle (key, failures) values ('listing:198.18.0.1', 19)");
    expect((await post(JSON.stringify(input()))).status).toBe(201);
    const refused = await post(JSON.stringify(input()));
    expect(refused.status).toBe(429);
    expect(await refused.json()).toMatchObject({ code: "rate_limited" });
  });
});

describe("reading listings", () => {
  async function insertListings(count: number, status = "active", first = 100001) {
    await pool.query(
      `insert into listings (number, category_id, version_id, seller_id, title, price_paise, condition, locality,
         pin_code, client_key_hash, status, attributes)
       select $5 + i, $1, $2, $3, 'Old listing', 10000, 'like-new', 'Indiranagar', '560038', md5(($5 + i)::text), $4,
         '{"brand": "apple", "under_warranty": false}'
       from generate_series(0, $6 - 1) as i`,
      [categoryId, versionId, sellerId, status, first, count],
    );
  }

  it("pages through active listings 24 at a time, newest first", async () => {
    await insertListings(30);
    const first = await listActiveListings({ category: "phones" });
    expect(first.items).toHaveLength(24);
    expect(first.items[0]).toMatchObject({ number: 100030, highlights: ["Apple"], cover: null });
    const second = await listActiveListings({ category: "phones", cursor: first.nextCursor ?? "" });
    expect(second.items.map((item) => item.number)).toEqual([100006, 100005, 100004, 100003, 100002, 100001]);
    expect(second.nextCursor).toBeNull();
  });

  it("answers 404 for a category that is not active", async () => {
    const list = (category: string) => GET(new NextRequest(`http://circle.test/api/v1/listings?category=${category}`));
    expect((await list("phones")).status).toBe(200);
    expect((await list("cameras")).status).toBe(404);
  });

  it("shows only active listings", async () => {
    await insertListings(1, "sold", 200000);
    await insertListings(1, "removed", 300000);
    expect((await listActiveListings({})).items).toEqual([]);
    expect(await getListing(200000)).toBeNull();
  });

  it("reads one listing with its pinned schema and nothing about the seller", async () => {
    await insertListings(1);
    await publish(2);
    const listing = await getListing(100001);
    expect(listing).toMatchObject({ versionId, version: 1, images: [] });
    expect(Object.keys(listing ?? {}).filter((key) => key.startsWith("seller"))).toEqual([]);
    expect(listing?.schema.fields.map((field) => field.key)).toEqual(["brand", "under_warranty", "warranty_expiry"]);
  });
});

describe("seller listing actions", () => {
  async function listingOf(owner: number) {
    const result = await createListing(input(), owner);
    if (!result.ok) throw new Error(result.error.message);
    return result.number;
  }

  async function statusOf(number: number) {
    const { rows } = await pool.query("select status from listings where number = $1", [number]);
    return rows[0].status;
  }

  it("lets a seller mark their own listing sold and then remove it", async () => {
    const number = await listingOf(sellerId);
    expect(await markSold(number)).toEqual({ ok: true });
    expect(await statusOf(number)).toBe("sold");
    expect(await removeListing(number)).toEqual({ ok: true });
    expect(await statusOf(number)).toBe("removed");
    expect(await yourListings()).toEqual([]);
  });

  it("never touches another seller's listing", async () => {
    const number = await listingOf(await createSeller("Ravi"));
    expect(await markSold(number)).toMatchObject({ ok: false });
    expect(await removeListing(number)).toMatchObject({ ok: false });
    expect(await statusOf(number)).toBe("active");
    expect(await yourListings()).toEqual([]);
  });

  it("refuses a seller who is signed out", async () => {
    const number = await listingOf(sellerId);
    session.user = null;
    await expect(markSold(number)).rejects.toThrow("redirect to sign in");
    expect(await statusOf(number)).toBe("active");
  });

  it("rejects a listing number of the wrong shape", async () => {
    expect(await markSold("100001 or 1=1")).toMatchObject({ ok: false });
  });
});
