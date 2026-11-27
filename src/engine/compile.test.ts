import { describe, expect, it } from "vitest";
import { canonicalJson, compile } from "./compile";
import type { DraftField, FieldType } from "./types";

function draft(key: string, type: FieldType, extra: Partial<DraftField> = {}): DraftField {
  const label = key.charAt(0).toUpperCase() + key.slice(1).replaceAll("_", " ");
  return {
    key,
    label,
    type,
    config: {},
    retired: false,
    group: "details",
    requirement: "optional",
    showWhen: null,
    allowedOptions: null,
    highlight: false,
    ...extra,
  };
}

const storage = draft("storage", "select", {
  config: {
    options: [
      { value: "64gb", label: "64 GB" },
      { value: "128gb", label: "128 GB" },
      { value: "256gb", label: "256 GB" },
      { value: "32gb", label: "32 GB", retired: true },
    ],
  },
});
const warranty = draft("under_warranty", "boolean");
const battery = draft("battery_health", "number", { config: { unit: "%", integer: true, min: 0, max: 100 } });

function messages(fields: DraftField[]): string[] {
  return compile(fields).diagnostics.map((d) => d.message);
}

describe("compile", () => {
  it("compiles fields in order with their kind, config and limits", () => {
    const { schema, diagnostics } = compile([battery, warranty]);
    expect(diagnostics).toEqual([]);
    expect(schema.fields).toEqual([
      {
        key: "battery_health",
        label: "Battery health",
        type: "number",
        kind: "number",
        group: "details",
        requirement: "optional",
        highlight: false,
        unit: "%",
        limits: { integer: true, min: 0, max: 100 },
      },
      {
        key: "under_warranty",
        label: "Under warranty",
        type: "boolean",
        kind: "boolean",
        group: "details",
        requirement: "optional",
        highlight: false,
      },
    ]);
  });

  it("drops config keys that do not apply to the type", () => {
    const { schema } = compile([draft("title", "textarea", { config: { unit: "cm", max: 3, maxLength: 80, default: "x" } })]);
    expect(schema.fields[0]).not.toHaveProperty("unit");
    expect(schema.fields[0]).not.toHaveProperty("default");
    expect(schema.fields[0].limits).toEqual({ maxLength: 80 });
  });

  it("skips retired fields", () => {
    expect(compile([draft("old", "text", { retired: true }), warranty]).schema.fields.map((f) => f.key)).toEqual([
      "under_warranty",
    ]);
  });

  it("keeps only allowed options and marks retired ones", () => {
    const { schema } = compile([{ ...storage, allowedOptions: ["64gb", "128gb", "32gb"] }]);
    expect(schema.fields[0].options).toEqual([
      { value: "64gb", label: "64 GB" },
      { value: "128gb", label: "128 GB" },
      { value: "32gb", label: "32 GB", retired: true },
    ]);
  });

  it("drops a condition without rules", () => {
    const { schema } = compile([warranty, draft("note", "text", { showWhen: { match: "all", rules: [] } })]);
    expect(schema.fields[1]).not.toHaveProperty("showWhen");
  });

  it("keeps a default that fits and reports none", () => {
    const { schema, diagnostics } = compile([{ ...storage, config: { ...storage.config, default: "64gb" } }]);
    expect(diagnostics).toEqual([]);
    expect(schema.fields[0].default).toBe("64gb");
  });

  it("drops a default outside the allowed options", () => {
    const { schema, diagnostics } = compile([
      { ...storage, allowedOptions: ["64gb", "128gb"], config: { ...storage.config, default: "256gb" } },
    ]);
    expect(schema.fields[0]).not.toHaveProperty("default");
    expect(diagnostics).toEqual([{ field: "storage", message: "The default of Storage is outside its limits or options" }]);
  });

  it.each<[string, DraftField[], string]>([
    [
      "a rule source that does not exist",
      [draft("note", "text", { showWhen: { match: "all", rules: [{ field: "ghost", op: "answered" }] } })],
      "Note depends on ghost, which does not exist",
    ],
    [
      "a rule source placed later",
      [draft("note", "text", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "answered" }] } }), warranty],
      "Note depends on under_warranty, which comes after it",
    ],
    [
      "a rule on itself",
      [draft("note", "text", { showWhen: { match: "all", rules: [{ field: "note", op: "answered" }] } })],
      "Note depends on note, which comes after it",
    ],
    [
      "a retired rule source",
      [
        { ...warranty, retired: true },
        draft("note", "text", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "answered" }] } }),
      ],
      "Note depends on under_warranty, which is retired",
    ],
    [
      "an operator the source does not offer",
      [warranty, draft("note", "text", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "at_least", value: 1 }] } })],
      "Note uses at_least, which Under warranty does not offer",
    ],
    [
      "a boolean rule with a text value",
      [warranty, draft("note", "text", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: "yes" }] } })],
      "Note depends on a value Under warranty cannot take",
    ],
    [
      "a rule on a retired option",
      [storage, draft("note", "text", { showWhen: { match: "all", rules: [{ field: "storage", op: "is", value: "32gb" }] } })],
      "Note depends on a value Storage cannot take",
    ],
    [
      "an empty is_any_of",
      [storage, draft("note", "text", { showWhen: { match: "all", rules: [{ field: "storage", op: "is_any_of", value: [] }] } })],
      "Note depends on a value Storage cannot take",
    ],
    [
      "a number rule with a text value",
      [battery, draft("note", "text", { showWhen: { match: "all", rules: [{ field: "battery_health", op: "at_most", value: "80" }] } })],
      "Note depends on a value Battery health cannot take",
    ],
    [
      "a date rule with an impossible date",
      [
        draft("bought", "date"),
        draft("note", "text", { showWhen: { match: "all", rules: [{ field: "bought", op: "at_least", value: "2026-02-30" }] } }),
      ],
      "Note depends on a value Bought cannot take",
    ],
    [
      "answered with a value",
      [warranty, draft("note", "text", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "answered", value: true }] } })],
      "Note depends on a value Under warranty cannot take",
    ],
    [
      "a default past its limits",
      [{ ...battery, config: { ...battery.config, default: 101 } }],
      "The default of Battery health is outside its limits or options",
    ],
    [
      "a default of the wrong type",
      [draft("boxed", "boolean", { config: { default: "yes" } })],
      "The default of Boxed is outside its limits or options",
    ],
    ["min above max", [draft("seats", "number", { config: { min: 5, max: 4 } })], "Seats has a minimum above its maximum"],
    [
      "minLength above maxLength",
      [draft("title", "text", { config: { minLength: 9, maxLength: 8 } })],
      "Title has a minimum above its maximum",
    ],
    [
      "minItems above maxItems",
      [
        draft("parts", "multiselect", {
          config: {
            minItems: 3,
            maxItems: 2,
            options: [
              { value: "a", label: "A" },
              { value: "b", label: "B" },
            ],
          },
        }),
      ],
      "Parts has a minimum above its maximum",
    ],
    [
      "a choice field with one live option",
      [{ ...storage, allowedOptions: ["64gb", "32gb"] }],
      "Storage needs at least two options",
    ],
    ["a choice field with no options", [draft("colour", "radio")], "Colour needs at least two options"],
    ["a duplicate key", [warranty, { ...warranty, label: "Warranty" }], "Warranty uses the key under_warranty, which another field already has"],
  ])("reports %s", (_, fields, message) => {
    expect(messages(fields)).toEqual([message]);
  });

  it.each<[string, DraftField]>([
    ["is on a live option", draft("n", "text", { showWhen: { match: "all", rules: [{ field: "storage", op: "is", value: "64gb" }] } })],
    ["is_not on a live option", draft("n", "text", { showWhen: { match: "all", rules: [{ field: "storage", op: "is_not", value: "64gb" }] } })],
    [
      "is_any_of on live options",
      draft("n", "text", { showWhen: { match: "any", rules: [{ field: "storage", op: "is_any_of", value: ["64gb", "128gb"] }] } }),
    ],
    ["is on a boolean", draft("n", "text", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: false }] } })],
    ["at_least on a number", draft("n", "text", { showWhen: { match: "all", rules: [{ field: "battery_health", op: "at_least", value: 80 }] } })],
    ["answered on a number", draft("n", "text", { showWhen: { match: "all", rules: [{ field: "battery_health", op: "answered" }] } })],
  ])("accepts %s", (_, target) => {
    expect(messages([storage, warranty, battery, target])).toEqual([]);
  });

  it("accepts includes on a live choice", () => {
    const parts = draft("parts", "multiselect", {
      config: {
        options: [
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ],
      },
    });
    const note = draft("n", "text", { showWhen: { match: "all", rules: [{ field: "parts", op: "includes", value: "a" }] } });
    expect(messages([parts, note])).toEqual([]);
  });
});

describe("canonicalJson", () => {
  it("sorts object keys at every depth and keeps array order", () => {
    expect(canonicalJson({ b: 1, a: { d: [2, 1], c: undefined, b: null } })).toBe('{"a":{"b":null,"d":[2,1]},"b":1}');
  });

  it("gives the same text for schemas built in a different key order", () => {
    const one = compile([battery, warranty]).schema;
    const two = { fields: one.fields.map((f) => Object.fromEntries(Object.entries(f).reverse())) };
    expect(canonicalJson(two)).toBe(canonicalJson(one));
  });
});
