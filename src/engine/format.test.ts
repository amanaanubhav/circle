import { describe, expect, it } from "vitest";
import { formatHighlight, formatInr, formatValue } from "./format";
import { field, storageOptions } from "./test-fields";
import type { CompiledField, Value } from "./types";

const accessories = field("accessories", "multiselect", {
  options: [
    { value: "charger", label: "Charger" },
    { value: "box", label: "Box" },
    { value: "bill", label: "Bill" },
  ],
});

describe("formatValue", () => {
  it.each<[string, CompiledField, Value, string]>([
    ["text as written", field("title", "text"), "Pixel 8", "Pixel 8"],
    ["a number with en-IN grouping", field("km", "number"), 123456.5, "1,23,456.5"],
    ["a four-digit number such as a year without a separator", field("year", "number"), 2023, "2023"],
    ["a number with its unit", field("screen", "number", { unit: "in" }), 6.1, "6.1 in"],
    ["a percentage without a space", field("battery", "number", { unit: "%" }), 85, "85%"],
    ["true as Yes", field("boxed", "boolean"), true, "Yes"],
    ["false as No", field("boxed", "boolean"), false, "No"],
    ["a date", field("bought", "date"), "2026-11-26", "26 Nov 2026"],
    ["the first of a month", field("bought", "date"), "2026-01-01", "1 Jan 2026"],
    ["a date in text as text", field("bought", "date"), "someday", "someday"],
    ["an option by its label", field("storage", "select", { options: storageOptions }), "128gb", "128 GB"],
    ["a retired option by its label", field("storage", "radio", { options: storageOptions }), "32gb", "32 GB"],
    ["an unknown option by its value", field("storage", "select", { options: storageOptions }), "1tb", "1tb"],
    ["one choice", accessories, ["box"], "Box"],
    ["two choices", accessories, ["charger", "box"], "Charger and Box"],
    ["three choices", accessories, ["charger", "box", "bill"], "Charger, Box and Bill"],
    ["dimensions with a unit", field("size", "dimensions", { unit: "cm" }), { l: 180, w: 85, h: 90 }, "180 x 85 x 90 cm"],
    ["dimensions without a unit", field("size", "dimensions"), { l: 1.5, w: 2, h: 3 }, "1.5 x 2 x 3"],
  ])("shows %s", (_, f, value, expected) => {
    expect(formatValue(f, value)).toBe(expected);
  });
});

describe("formatHighlight", () => {
  const armrests = field("armrests", "radio", {
    options: [
      { value: "none", label: "None" },
      { value: "fixed", label: "Fixed" },
    ],
  });

  it.each<[string, CompiledField, Value, string | null]>([
    ["true as the field's label", field("noise_cancelling", "boolean"), true, "Noise cancelling"],
    ["false as nothing", field("noise_cancelling", "boolean"), false, null],
    ["a None option as nothing", armrests, "none", null],
    ["any other option by its label", armrests, "fixed", "Fixed"],
    ["a percentage after its label", field("battery_health", "number", { unit: "%" }), 86, "Battery health 86%"],
    ["a number with its unit", field("capacity", "number", { unit: "kg" }), 7.5, "7.5 kg"],
  ])("shows %s", (_, f, value, expected) => {
    expect(formatHighlight(f, value)).toBe(expected);
  });
});

describe("formatInr", () => {
  it.each([
    [3_200_000, "₹32,000"],
    [1_000_000_000, "₹1,00,00,000"],
    [100, "₹1"],
    [3_200_050, "₹32,001"],
    [0, "₹0"],
  ])("shows %i paise as %s", (paise, expected) => {
    expect(formatInr(paise)).toBe(expected);
  });
});
