import "server-only";
import { randomInt } from "node:crypto";
import { and, DrizzleQueryError, eq, gt, sql } from "drizzle-orm";
import { DatabaseError } from "pg";
import { z } from "zod";
import { validate } from "@/engine";
import { MAX_RUPEES } from "@/lib/limits";
import { todayInIndia } from "@/lib/today";
import { hashToken } from "@/server/auth/session";
import { latestVersion } from "@/server/catalog";
import { db } from "@/server/db";
import { categories, listings } from "@/server/db/schema";

const MAX_LISTINGS = 2000;
// Keeps one account from filling the total cap for everyone.
const MAX_LISTINGS_PER_SELLER_PER_DAY = 20;

const commonMessages: Record<string, string> = {
  title: "Enter a title of 5 to 80 characters",
  description: "Keep the description to 2,000 characters",
  priceRupees: "Enter a price from ₹1 to ₹1 crore in whole rupees",
  originalPriceRupees: "The original price must be higher than the price, up to ₹1 crore",
  condition: "Select the condition",
  buyerNote: "Keep the note for buyers to 500 characters",
  locality: "Enter a locality of 2 to 60 characters",
  city: "Enter a city of 2 to 40 characters",
  pinCode: "Enter a six-digit PIN code",
};

// Postgres counts code points, where zod counts UTF-16 units, and refuses NUL in text.
const text = (min: number, max: number) =>
  z
    .string()
    .trim()
    .refine((s) => !s.includes("\0") && [...s].length >= min && [...s].length <= max);

const createListingInput = z.strictObject({
  categoryId: z.int().positive(),
  versionId: z.int().positive(),
  clientKey: z.string().regex(/^[A-Za-z0-9_-]{22,64}$/),
  common: z
    .strictObject({
      title: text(5, 80),
      description: text(0, 2000).default(""),
      priceRupees: z.int().min(1).max(MAX_RUPEES),
      originalPriceRupees: z.int().max(MAX_RUPEES).optional(),
      condition: z.enum(["brand-new", "like-new", "lightly-used", "regularly-used", "needs-repair"]),
      buyerNote: text(0, 500).default(""),
      locality: text(2, 60),
      city: text(2, 40).default("Bengaluru"),
      pinCode: z.string().regex(/^[1-9][0-9]{5}$/),
    })
    .refine((c) => c.originalPriceRupees === undefined || c.originalPriceRupees > c.priceRupees, {
      path: ["originalPriceRupees"],
    }),
  attributes: z
    .record(z.string(), z.unknown())
    .refine((attributes) => Object.values(attributes).flat().every((v) => typeof v !== "string" || !v.includes("\0"))),
});

export type CreateListingInput = z.infer<typeof createListingInput>;

type ErrorBody = { code: string; message: string; fields?: Record<string, string>; currentVersionId?: number };
type Failure = { ok: false; status: number; error: ErrorBody };
export type CreateListingResult = { ok: true; number: number } | Failure;

export function fail(status: number, code: string, message: string, extra?: Omit<ErrorBody, "code" | "message">): Failure {
  return { ok: false, status, error: { code, message, ...extra } };
}

export function parseCreateListing(body: unknown): { ok: true; input: CreateListingInput } | Failure {
  const parsed = createListingInput.safeParse(body);
  if (parsed.success) return { ok: true, input: parsed.data };
  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const [group, key] = issue.path;
    const known = issue.path.length === 2 && group === "common" && typeof key === "string";
    if (!known || !Object.hasOwn(commonMessages, key)) {
      return fail(400, "invalid_request", "The request does not match what this endpoint expects.");
    }
    fields[`common.${key}`] = commonMessages[key];
  }
  return fail(422, "validation_failed", "Some answers need fixing.", { fields });
}

async function findByKey(executor: Pick<typeof db, "select">, clientKeyHash: string, sellerId: number) {
  const [row] = await executor
    .select({ number: listings.number, sellerId: listings.sellerId })
    .from(listings)
    .where(eq(listings.clientKeyHash, clientKeyHash));
  if (!row) return null;
  return row.sellerId === sellerId
    ? ({ ok: true, number: row.number } as const)
    : fail(400, "invalid_request", "This request key has already been used.");
}

async function freshVersion(executor: Pick<typeof db, "select">, input: CreateListingInput) {
  const version = await latestVersion(input.categoryId, executor);
  if (!version) return fail(404, "not_found", "We could not find that category.");
  if (version.id !== input.versionId) {
    return fail(409, "schema_changed", "This form has changed since you started.", {
      currentVersionId: version.id,
    });
  }
  return { ok: true, version } as const;
}

export async function createListing(input: CreateListingInput, sellerId: number): Promise<CreateListingResult> {
  const clientKeyHash = hashToken(input.clientKey);
  const repeat = await findByKey(db, clientKeyHash, sellerId);
  if (repeat) return repeat;

  const fresh = await freshVersion(db, input);
  if (!fresh.ok) return fresh;
  const { version } = fresh;
  const result = validate(version.schema, input.attributes, todayInIndia());
  if (!result.ok) {
    const fields = Object.fromEntries(Object.entries(result.errors).map(([k, v]) => [`attributes.${k}`, v]));
    return fail(422, "validation_failed", "Some answers need fixing.", { fields });
  }
  const { common } = input;
  try {
    return await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext('create_listing'))`);
      // Publish and restore lock this row for update, so no newer version can land before this commits.
      await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, input.categoryId)).for("share");
      const current = await freshVersion(tx, input);
      if (!current.ok) return current;
      const [{ total }] = await tx.select({ total: sql<number>`count(*)::int` }).from(listings);
      if (total >= MAX_LISTINGS) {
        return fail(503, "listing_limit_reached", "This demo has reached its listing limit. Try again tomorrow.");
      }
      const [{ today }] = await tx
        .select({ today: sql<number>`count(*)::int` })
        .from(listings)
        .where(and(eq(listings.sellerId, sellerId), gt(listings.createdAt, sql`now() - interval '1 day'`)));
      if (today >= MAX_LISTINGS_PER_SELLER_PER_DAY) {
        return fail(429, "rate_limited", "You have listed a lot today. Try again tomorrow.");
      }
      for (;;) {
        const [inserted] = await tx
          .insert(listings)
          .values({
            number: randomInt(100_000, 1_000_000),
            categoryId: input.categoryId,
            versionId: version.id,
            sellerId,
            title: common.title,
            description: common.description,
            pricePaise: common.priceRupees * 100,
            originalPricePaise: common.originalPriceRupees === undefined ? null : common.originalPriceRupees * 100,
            condition: common.condition,
            buyerNote: common.buyerNote,
            locality: common.locality,
            city: common.city,
            pinCode: common.pinCode,
            attributes: result.values,
            clientKeyHash,
          })
          .onConflictDoNothing()
          .returning({ number: listings.number });
        if (inserted) return { ok: true, number: inserted.number } as const;
        // The conflict was either the client key (a concurrent retry) or the random number.
        const raced = await findByKey(tx, clientKeyHash, sellerId);
        if (raced) return raced;
      }
    });
  } catch (error) {
    // The CHECKs stay the authority; the attributes size is measured on jsonb::text, not JSON.stringify.
    if (!(error instanceof DrizzleQueryError && error.cause instanceof DatabaseError && error.cause.code === "23514")) {
      throw error;
    }
    const tooLong = error.cause.constraint === "listings_attributes_check";
    return fail(422, "validation_failed", "Some answers need fixing.", {
      fields: tooLong ? { attributes: "These details are too long to save" } : {},
    });
  }
}
