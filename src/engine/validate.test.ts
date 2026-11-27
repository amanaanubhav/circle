import { describe, expect, it } from "vitest";
import { validate } from "./validate";
import { field, storageOptions } from "./test-fields";
import type { CompiledField, CompiledSchema } from "./types";

const today = "2026-11-27";

function errorFor(f: CompiledField, value: unknown): string | undefined {
  const result = validate({ fields: [f] }, value === undefined ? {} : { [f.key]: value }, today);
  return result.ok ? undefined : result.errors[f.key];
}

const accessories = [
  { value: "charger", label: "Charger" },
  { value: "box", label: "Box" },
  { value: "bill", label: "Bill" },
  { value: "case", label: "Case", retired: true },
];

describe("validate one field", () => {
  it.each<[string, CompiledField, unknown, string | undefined]>([
    ["accepts a missing optional value", field("title", "text"), undefined, undefined],
    ["asks for a required text", field("title", "text", { requirement: "required" }), undefined, "Enter the title"],
    ["asks for a required blank text", field("title", "text", { requirement: "required" }), "   ", "Enter the title"],
    ["keeps an acronym label", field("IMEI", "text", { requirement: "required" }), undefined, "Enter the IMEI"],
    ["rejects a number as text", field("title", "text"), 5, "Enter the title"],
    ["accepts text at its maximum", field("title", "text", { limits: { maxLength: 5 } }), "abcde", undefined],
    [
      "rejects text past its maximum",
      field("title", "text", { limits: { maxLength: 5 } }),
      "abcdef",
      "Title must be 5 characters or fewer",
    ],
    ["accepts text at its minimum", field("title", "textarea", { limits: { minLength: 3 } }), "abc", undefined],
    [
      "rejects text below its minimum",
      field("title", "textarea", { limits: { minLength: 3 } }),
      " ab ",
      "Title must be at least 3 characters",
    ],
    [
      "asks for a required number",
      field("battery_health", "number", { requirement: "required" }),
      undefined,
      "Enter the battery health",
    ],
    ["accepts zero for a required number", field("count", "number", { requirement: "required" }), 0, undefined],
    ["rejects a numeric string", field("battery_health", "number"), "90", "Battery health must be a number"],
    ["rejects NaN", field("battery_health", "number"), Number.NaN, "Battery health must be a number"],
    ["accepts a number at its minimum", field("battery_health", "number", { limits: { min: 0, max: 100 } }), 0, undefined],
    ["accepts a number at its maximum", field("battery_health", "number", { limits: { min: 0, max: 100 } }), 100, undefined],
    [
      "rejects a number just past its maximum",
      field("battery_health", "number", { limits: { min: 0, max: 100 } }),
      100.5,
      "Battery health must be between 0 and 100",
    ],
    [
      "rejects a number just below its minimum",
      field("battery_health", "number", { limits: { min: 0, max: 100 } }),
      -1,
      "Battery health must be between 0 and 100",
    ],
    ["states a lone minimum", field("seats", "number", { limits: { min: 1 } }), 0, "Seats must be at least 1"],
    ["states a lone maximum", field("seats", "number", { limits: { max: 12 } }), 13, "Seats must be at most 12"],
    ["rejects a decimal for an integer field", field("seats", "number", { limits: { integer: true } }), 2.5, "Seats must be a whole number"],
    ["asks for a required choice", field("storage", "select", { requirement: "required" }), undefined, "Select the storage"],
    ["accepts a live option", field("storage", "radio", { options: storageOptions }), "64gb", undefined],
    ["rejects a retired option", field("storage", "select", { options: storageOptions }), "32gb", "Select the storage"],
    ["rejects an unknown option", field("storage", "select", { options: storageOptions }), "1tb", "Select the storage"],
    ["accepts live choices", field("accessories", "multiselect", { options: accessories }), ["box", "bill"], undefined],
    ["rejects a retired choice", field("accessories", "multiselect", { options: accessories }), ["case"], "Select the accessories"],
    ["rejects a repeated choice", field("accessories", "multiselect", { options: accessories }), ["box", "box"], "Select the accessories"],
    ["rejects a single string as choices", field("accessories", "multiselect", { options: accessories }), "box", "Select the accessories"],
    [
      "asks for required choices when none are picked",
      field("accessories", "multiselect", { requirement: "required", options: accessories }),
      [],
      "Select the accessories",
    ],
    [
      "accepts choices at the minimum",
      field("accessories", "multiselect", { options: accessories, limits: { minItems: 2 } }),
      ["box", "bill"],
      undefined,
    ],
    [
      "rejects choices below the minimum",
      field("accessories", "multiselect", { options: accessories, limits: { minItems: 2 } }),
      ["box"],
      "Select at least 2 for the accessories",
    ],
    [
      "accepts choices at the maximum",
      field("accessories", "multiselect", { options: accessories, limits: { maxItems: 2 } }),
      ["box", "bill"],
      undefined,
    ],
    [
      "rejects choices past the maximum",
      field("accessories", "multiselect", { options: accessories, limits: { maxItems: 2 } }),
      ["box", "bill", "charger"],
      "Select at most 2 for the accessories",
    ],
    ["accepts false for a required boolean", field("boxed", "boolean", { requirement: "required" }), false, undefined],
    ["asks for a required boolean", field("boxed", "boolean", { requirement: "required" }), undefined, "Select yes or no for boxed"],
    ["rejects a string boolean", field("boxed", "boolean"), "true", "Select yes or no for boxed"],
    ["accepts a date", field("bought", "date"), "2024-02-29", undefined],
    ["rejects an impossible date", field("bought", "date"), "2025-02-29", "Enter the bought as a date"],
    ["rejects a date in another format", field("bought", "date"), "26/11/2026", "Enter the bought as a date"],
    ["accepts today for a future date", field("expiry", "date", { limits: { range: "future" } }), today, undefined],
    [
      "rejects yesterday for a future date",
      field("warranty_expiry_date", "date", { limits: { range: "future" } }),
      "2026-11-26",
      "Warranty expiry date must be today or later",
    ],
    ["accepts today for a past date", field("bought", "date", { limits: { range: "past" } }), today, undefined],
    [
      "rejects tomorrow for a past date",
      field("bought", "date", { limits: { range: "past" } }),
      "2026-11-28",
      "Bought must be today or earlier",
    ],
    ["accepts dimensions", field("size", "dimensions"), { l: 180, w: 85, h: 90 }, undefined],
    [
      "rejects dimensions with a missing side",
      field("size", "dimensions"),
      { l: 180, w: 85 },
      "Enter the size as three numbers above zero",
    ],
    [
      "rejects dimensions with an extra key",
      field("size", "dimensions"),
      { l: 1, w: 1, h: 1, d: 1 },
      "Enter the size as three numbers above zero",
    ],
    ["rejects a zero side", field("size", "dimensions"), { l: 0, w: 1, h: 1 }, "Enter the size as three numbers above zero"],
    ["rejects a text side", field("size", "dimensions"), { l: "1", w: 1, h: 1 }, "Enter the size as three numbers above zero"],
    ["accepts a side at the maximum", field("size", "dimensions", { limits: { max: 200 } }), { l: 200, w: 1, h: 1 }, undefined],
    [
      "rejects a side past the maximum",
      field("size", "dimensions", { unit: "cm", limits: { max: 200 } }),
      { l: 1, w: 201, h: 1 },
      "Each side of the size must be 200 cm or less",
    ],
  ])("%s", (_, f, value, expected) => {
    expect(errorFor(f, value)).toBe(expected);
  });
});

describe("validate a form", () => {
  const schema: CompiledSchema = {
    fields: [
      field("under_warranty", "boolean", { requirement: "required" }),
      field("warranty_expiry", "date", {
        requirement: "required",
        showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: true }] },
      }),
      field("accessories", "multiselect", { options: accessories }),
      field("title", "text"),
    ],
  };

  it("rejects an unknown key", () => {
    expect(validate(schema, { under_warranty: false, colour: "red" }, today)).toEqual({
      ok: false,
      errors: { colour: "This is not a field of this form" },
    });
  });

  it("requires a field only while it is visible", () => {
    expect(validate(schema, { under_warranty: true }, today)).toEqual({
      ok: false,
      errors: { warranty_expiry: "Enter the warranty expiry" },
    });
    expect(validate(schema, { under_warranty: false }, today)).toEqual({ ok: true, values: { under_warranty: false } });
  });

  it("drops the value of a hidden field", () => {
    expect(validate(schema, { under_warranty: false, warranty_expiry: "not a date" }, today)).toEqual({
      ok: true,
      values: { under_warranty: false },
    });
  });

  it("cleans text, orders choices and leaves out empty answers", () => {
    expect(
      validate(schema, { under_warranty: false, accessories: ["bill", "charger"], title: "  Pixel 8 " }, today),
    ).toEqual({ ok: true, values: { under_warranty: false, accessories: ["charger", "bill"], title: "Pixel 8" } });
    expect(validate(schema, { under_warranty: false, accessories: [], title: "" }, today)).toEqual({
      ok: true,
      values: { under_warranty: false },
    });
  });

  it("reports every failing field at once", () => {
    const result = validate(schema, { title: 4 }, today);
    expect(result.ok ? [] : Object.keys(result.errors)).toEqual(["under_warranty", "title"]);
  });
});
