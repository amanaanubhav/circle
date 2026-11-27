import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/v1/listings/route";
import { createListing, parseCreateListing, type CreateListingInput } from "@/server/listings/create";
import { pool, resetTables } from "./db";

const session = vi.hoisted(() => ({ user: null as { id: number } | null }));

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

async function publish(version: number) {
  const { rows } = await pool.query<{ id: string }>(
    `insert into category_versions (category_id, version, checksum, schema)
     values ($1, $2, repeat('a', 64), $3) returning id`,
    [categoryId, version, { fields }],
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

  it("reports common field errors by key and rejects unexpected keys", () => {
    const body = { ...input(), common: { ...input().common, title: "abc" } };
    expect(parseCreateListing(body)).toMatchObject({
      status: 422,
      error: { fields: { "common.title": expect.any(String) } },
    });
    expect(parseCreateListing({ ...input(), sellerId: 1 })).toMatchObject({ status: 400 });
    expect(parseCreateListing({ ...input(), clientKey: "short" })).toMatchObject({ status: 400 });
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
});
