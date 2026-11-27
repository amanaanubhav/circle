import { describe, expect, it, vi } from "vitest";
import { createSession, hashToken } from "./session";

const inserted = vi.hoisted(() => [] as unknown[]);

vi.mock("@/server/db", () => ({
  db: { insert: () => ({ values: async (row: unknown) => void inserted.push(row) }) },
}));

describe("session tokens", () => {
  it("hashes a token to lowercase sha256 hex", () => {
    expect(hashToken("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  it("gives out a 256-bit base64url token and stores only its hash", async () => {
    const { token, expiresAt } = await createSession(7, "admin");
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(inserted).toEqual([{ id: hashToken(token), userId: 7, expiresAt }]);
  });

  it("gives sellers 30 days and admins 12 hours", async () => {
    const now = Date.now();
    const seller = await createSession(1, "seller");
    const admin = await createSession(2, "admin");
    expect(seller.expiresAt.getTime() - now).toBeCloseTo(30 * 24 * 3600_000, -4);
    expect(admin.expiresAt.getTime() - now).toBeCloseTo(12 * 3600_000, -4);
  });
});
