import { describe, expect, it } from "vitest";
import { field } from "@/engine/test-fields";
import { carryOver, MAX_DRAFT_AGE_MS, newClientKey, newDraft, parseDraft } from "./draft";

const fields = [field("brand", "text"), field("box_included", "boolean", { default: true })];

describe("newClientKey", () => {
  it("is 16 random bytes as base64url, which the API accepts", () => {
    const keys = new Set(Array.from({ length: 50 }, newClientKey));
    expect(keys.size).toBe(50);
    for (const key of keys) expect(key).toMatch(/^[A-Za-z0-9_-]{22}$/);
  });
});

describe("newDraft", () => {
  it("prefills defaults as raw input and starts at step 1", () => {
    const draft = newDraft(17, fields, 1000);
    expect(draft).toMatchObject({ versionId: 17, attributes: { box_included: "true" }, step: 1, savedAt: 1000 });
  });
});

describe("parseDraft", () => {
  const saved = newDraft(17, fields, 0);
  const stored = JSON.stringify(saved);

  it("keeps a draft up to 14 days old", () => {
    expect(parseDraft(stored, MAX_DRAFT_AGE_MS)).toEqual(saved);
  });

  it("drops a draft older than 14 days", () => {
    expect(parseDraft(stored, MAX_DRAFT_AGE_MS + 1)).toBeNull();
  });

  it("drops anything that is not a draft", () => {
    expect(parseDraft("{", 0)).toBeNull();
    expect(parseDraft(JSON.stringify({ ...saved, clientKey: "short" }), 0)).toBeNull();
    expect(parseDraft(JSON.stringify({ ...saved, step: 4 }), 0)).toBeNull();
  });
});

describe("carryOver", () => {
  it("keeps only answers whose keys are still in the form", () => {
    expect(carryOver({ brand: "Apple", storage: "128" }, fields)).toEqual({ brand: "Apple" });
  });
});
