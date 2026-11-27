import { z } from "zod";
import { toInput } from "@/engine";
import type { CompiledField, RawInput } from "@/engine";
import { emptyCommon, type Common } from "./common";

export type Step = 1 | 2 | 3;

export type Draft = {
  versionId: number;
  clientKey: string;
  attributes: Record<string, RawInput>;
  common: Common;
  step: Step;
  savedAt: number;
};

// zod probes for eval with new Function, which the CSP reports as a violation even though zod catches it
z.config({ jitless: true });

export const MAX_DRAFT_AGE_MS = 14 * 24 * 60 * 60 * 1000;

const text = z.string().max(5000);

const draftShape = z.object({
  versionId: z.int().positive(),
  clientKey: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  attributes: z.record(
    z.string(),
    z.union([text, z.array(text).max(50), z.object({ l: text, w: text, h: text })]),
  ),
  common: z.object({
    condition: text,
    buyerNote: text,
    title: text,
    description: text,
    priceRupees: text,
    originalPriceRupees: text,
    locality: text,
    pinCode: text,
  }),
  step: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  savedAt: z.number(),
});

const storageKey = (slug: string) => `circle.sell.${slug}`;

export function newClientKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function newDraft(versionId: number, fields: CompiledField[], now: number): Draft {
  const attributes: Record<string, RawInput> = {};
  for (const field of fields) {
    if (field.default !== undefined) attributes[field.key] = toInput(field, field.default);
  }
  return { versionId, clientKey: newClientKey(), attributes, common: emptyCommon, step: 1, savedAt: now };
}

export function parseDraft(stored: string, now: number): Draft | null {
  try {
    const draft = draftShape.parse(JSON.parse(stored));
    return now - draft.savedAt <= MAX_DRAFT_AGE_MS ? draft : null;
  } catch {
    return null;
  }
}

// Answers to fields that no longer exist are dropped; a key never changes its kind.
export function carryOver(attributes: Record<string, RawInput>, fields: CompiledField[]): Record<string, RawInput> {
  const keys = new Set(fields.map((field) => field.key));
  return Object.fromEntries(Object.entries(attributes).filter(([key]) => keys.has(key)));
}

export function readDraft(slug: string, now: number): Draft | null {
  try {
    const stored = localStorage.getItem(storageKey(slug));
    const draft = stored === null ? null : parseDraft(stored, now);
    if (stored !== null && !draft) localStorage.removeItem(storageKey(slug));
    return draft;
  } catch {
    return null;
  }
}

export function writeDraft(slug: string, draft: Draft) {
  try {
    localStorage.setItem(storageKey(slug), JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch {}
}

export function clearDraft(slug: string) {
  try {
    localStorage.removeItem(storageKey(slug));
  } catch {}
}
