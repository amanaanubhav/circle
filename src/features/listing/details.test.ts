import { describe, expect, it } from "vitest";
import { field } from "@/engine/test-fields";
import { answeredFields } from "./details";

const schema = {
  fields: [
    field("brand", "text"),
    field("model", "text"),
    field("warranty", "boolean"),
    field("warranty_until", "date", { showWhen: { match: "all", rules: [{ field: "warranty", op: "is", value: true }] } }),
  ],
};

describe("answeredFields", () => {
  it("keeps visible answered fields in schema order", () => {
    const values = { warranty: true, brand: "Samsung", warranty_until: "2027-03-27" };
    expect(answeredFields(schema, values).map((f) => f.key)).toEqual(["brand", "warranty", "warranty_until"]);
  });

  it("drops a stored answer whose field is now hidden", () => {
    const values = { warranty: false, warranty_until: "2027-03-27" };
    expect(answeredFields(schema, values).map((f) => f.key)).toEqual(["warranty"]);
  });
});
