import { describe, expect, it } from "vitest";
import { field } from "@/engine/test-fields";
import { completeness } from "./completeness";

const schema = {
  fields: [
    field("brand", "text", { requirement: "required" }),
    field("battery_health", "number", { requirement: "recommended" }),
    field("colour", "text", { requirement: "recommended" }),
    field("box_included", "boolean"),
    field("under_warranty", "boolean", { requirement: "required" }),
    field("warranty_expiry", "date", {
      requirement: "required",
      showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: true }] },
    }),
  ],
};

describe("completeness", () => {
  it("counts visible required and recommended fields and ignores optional ones", () => {
    expect(completeness(schema, { brand: "Apple", box_included: true, under_warranty: false })).toEqual({
      answered: 2,
      total: 4,
      missingRecommended: ["Battery health", "Colour"],
    });
  });

  it("counts a revealed field once its condition holds", () => {
    expect(completeness(schema, { under_warranty: true, battery_health: 91 })).toEqual({
      answered: 2,
      total: 5,
      missingRecommended: ["Colour"],
    });
  });
});
