import { describe, expect, it, vi } from "vitest";
import { safeNextPath } from "./current-user";

vi.mock("@/server/db", () => ({ db: {} }));

describe("safeNextPath", () => {
  it("keeps a same-origin path with its query and fragment", () => {
    expect(safeNextPath("/sell/check?draft=1#price")).toBe("/sell/check?draft=1#price");
  });

  it.each([
    ["an absolute URL", "https://evil.example/"],
    ["a protocol-relative URL", "//evil.example/"],
    ["a backslash host", "/\\evil.example/"],
    ["a tab before the host", "/\t/evil.example/"],
    ["a dot segment that collapses to two slashes", "/.//evil.example/"],
    ["a javascript URL", "javascript:alert(1)"],
    ["a relative path", "sell"],
    ["an empty string", ""],
    ["a value that is not a string", ["/sell"]],
  ])("falls back to the home page for %s", (_, value) => {
    expect(safeNextPath(value)).toBe("/");
  });
});
