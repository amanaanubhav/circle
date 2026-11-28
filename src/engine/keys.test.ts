import { describe, expect, it } from "vitest";
import { keyFrom } from "./keys";

describe("keyFrom", () => {
  it.each([
    ["Battery health", "battery_health"],
    ["Screen size (inches)", "screen_size_inches"],
    ["4K support", "field_4k_support"],
    ["Number of previous owners including the first", "number_of_previous_owners_including"],
    ["Constructor", "constructor_2"],
    ["Prototype", "prototype_2"],
  ])("makes %s into %s", (label, key) => {
    expect(keyFrom(label, new Set())).toBe(key);
  });

  it("steps past keys that are taken", () => {
    expect(keyFrom("RAM", new Set(["ram", "ram_2"]))).toBe("ram_3");
  });
});
