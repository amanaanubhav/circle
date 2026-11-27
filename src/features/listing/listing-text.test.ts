import { describe, expect, it } from "vitest";
import { ageText, savingText } from "./listing-text";

describe("ageText", () => {
  const now = new Date("2026-11-27T10:00:00+05:30");

  it.each([
    ["earlier the same day", "2026-11-27T00:10:00+05:30", "today"],
    ["the previous day in India even when under 24 hours ago", "2026-11-26T23:50:00+05:30", "yesterday"],
    ["a few days ago", "2026-11-24T18:00:00+05:30", "3 days ago"],
    ["across a month end", "2026-10-28T09:00:00+05:30", "30 days ago"],
    ["a clock slightly ahead of the server", "2026-11-27T10:05:00+05:30", "today"],
  ])("reads %s", (_, created, expected) => {
    expect(ageText(new Date(created), now)).toBe(expected);
  });

  it("counts days on the India calendar, not UTC", () => {
    expect(ageText(new Date("2026-11-26T18:00:00Z"), new Date("2026-11-26T19:00:00Z"))).toBe("yesterday");
  });
});

describe("savingText", () => {
  it("names the difference in rupees", () => {
    expect(savingText(3_200_000, 6_990_000)).toBe("Save ₹37,900");
  });

  it.each([
    ["no original price", null],
    ["an original price that is not higher", 3_200_000],
  ])("is empty with %s", (_, original) => {
    expect(savingText(3_200_000, original)).toBeNull();
  });
});
