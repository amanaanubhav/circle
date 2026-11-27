import { describe, expect, it } from "vitest";
import { fieldTypes, kindOf } from "./registry";
import { fromInput, toInput } from "./input";
import { field } from "./test-fields";
import type { FieldType, RawInput, Value } from "./types";

describe("registry", () => {
  it.each([
    ["text", "string"],
    ["textarea", "string"],
    ["number", "number"],
    ["select", "choice"],
    ["radio", "choice"],
    ["multiselect", "choices"],
    ["date", "date"],
    ["boolean", "boolean"],
    ["dimensions", "dimensions"],
  ] as const)("gives %s the %s kind", (type, kind) => {
    expect(kindOf(type)).toBe(kind);
  });

  it("offers answered on every type", () => {
    for (const def of Object.values(fieldTypes)) expect(def.operators).toContain("answered");
  });

  it("lets select and radio share operators and config", () => {
    expect(fieldTypes.select).toEqual(fieldTypes.radio);
  });
});

describe("fromInput", () => {
  it.each<[FieldType, RawInput, Value | undefined]>([
    ["text", "", undefined],
    ["text", "   ", undefined],
    ["text", "Blue", "Blue"],
    ["textarea", "two\nlines", "two\nlines"],
    ["number", "", undefined],
    ["number", "42", 42],
    ["number", " -3.5 ", -3.5],
    ["number", ".5", 0.5],
    ["number", "12abc", "12abc"],
    ["number", "1e3", "1e3"],
    ["date", "", undefined],
    ["date", "2026-11-26", "2026-11-26"],
    ["select", "", undefined],
    ["radio", "128gb", "128gb"],
    ["boolean", "", undefined],
    ["boolean", "true", true],
    ["boolean", "false", false],
    ["boolean", "maybe", "maybe"],
    ["multiselect", [], undefined],
    ["multiselect", ["box", "bill"], ["box", "bill"]],
    ["dimensions", { l: "", w: " ", h: "" }, undefined],
    ["dimensions", { l: "180", w: "85.5", h: "90" }, { l: 180, w: 85.5, h: 90 }],
  ])("reads %s input %j as %j", (type, raw, expected) => {
    expect(fromInput(field("f", type), raw)).toEqual(expected);
  });

  it("marks an unparseable side of dimensions as not a number", () => {
    expect(fromInput(field("f", "dimensions"), { l: "1", w: "x", h: "" })).toEqual({ l: 1, w: Number.NaN, h: Number.NaN });
  });
});

describe("toInput", () => {
  it.each<[FieldType, Value | undefined, RawInput]>([
    ["text", undefined, ""],
    ["text", "Blue", "Blue"],
    ["number", 6.1, "6.1"],
    ["date", "2026-11-26", "2026-11-26"],
    ["select", "128gb", "128gb"],
    ["boolean", true, "true"],
    ["boolean", false, "false"],
    ["boolean", undefined, ""],
    ["multiselect", undefined, []],
    ["multiselect", ["box"], ["box"]],
    ["dimensions", undefined, { l: "", w: "", h: "" }],
    ["dimensions", { l: 180, w: 85, h: 90 }, { l: "180", w: "85", h: "90" }],
  ])("writes %s value %j as %j", (type, value, expected) => {
    expect(toInput(field("f", type), value)).toEqual(expected);
  });

  it.each<[FieldType, RawInput]>([
    ["number", "42"],
    ["boolean", "false"],
    ["multiselect", ["a", "b"]],
    ["dimensions", { l: "1", w: "2", h: "3" }],
  ])("round trips %s input %j", (type, raw) => {
    const f = field("f", type);
    const value = fromInput(f, raw);
    expect(toInput(f, value)).toEqual(raw);
  });
});
