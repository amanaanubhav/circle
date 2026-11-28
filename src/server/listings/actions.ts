"use server";

import { and, eq, ne, type SQL } from "drizzle-orm";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/server/auth/current-user";
import { db } from "@/server/db";
import { listings } from "@/server/db/schema";

type StatusResult = { ok: true } | { ok: false; message: string };

const listingNumber = z.int().min(100_000).max(999_999);

async function setStatus(number: unknown, status: "sold" | "removed", from: SQL): Promise<StatusResult> {
  const user = await requireUser("/account/listings");
  const parsed = listingNumber.safeParse(number);
  if (!parsed.success) return { ok: false, message: "We could not find that listing." };
  const updated = await db
    .update(listings)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(listings.number, parsed.data), eq(listings.sellerId, user.id), from))
    .returning({ number: listings.number });
  if (updated.length === 0) return { ok: false, message: "We could not find that listing." };
  refresh();
  return { ok: true };
}

export async function markSold(number: unknown): Promise<StatusResult> {
  return setStatus(number, "sold", eq(listings.status, "active"));
}

export async function removeListing(number: unknown): Promise<StatusResult> {
  return setStatus(number, "removed", ne(listings.status, "removed"));
}
