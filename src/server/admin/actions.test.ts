import { describe, expect, it, vi } from "vitest";

const made = vi.hoisted(() => new Set<unknown>());

vi.mock("@/server/db", () => ({ db: {} }));
vi.mock("@/server/auth/current-user", () => ({ requireAdmin: vi.fn() }));
vi.mock("./action", async (importOriginal) => {
  const original = await importOriginal<typeof import("./action")>();
  return {
    ...original,
    adminAction: (...args: Parameters<typeof original.adminAction>) => {
      const action = original.adminAction(...args);
      made.add(action);
      return action;
    },
  };
});

describe("admin actions", () => {
  it("are all made by adminAction", async () => {
    const actions = await import("./actions");
    const exports = Object.values(actions);
    expect(exports.length).toBeGreaterThan(0);
    for (const value of exports) expect(made.has(value)).toBe(true);
  });
});
