import { describe, expect, it } from "vitest";
import { visibleFields } from "./visibility";
import { field, storageOptions } from "./test-fields";
import type { CompiledField, CompiledSchema, Rule, Value } from "./types";

function shownWith(source: CompiledField, rule: Omit<Rule, "field">, value: Value | undefined): boolean {
  const target = field("target", "text", { showWhen: { match: "all", rules: [{ field: source.key, ...rule }] } });
  const values = value === undefined ? {} : { [source.key]: value };
  return visibleFields({ fields: [source, target] }, values).has("target");
}

const storage = field("storage", "select", { options: storageOptions });
const accessories = field("accessories", "multiselect");
const warranty = field("under_warranty", "boolean");
const battery = field("battery_health", "number");
const purchased = field("purchase_date", "date");
const title = field("title", "text");

describe("operators", () => {
  it.each<[string, CompiledField, Omit<Rule, "field">, Value | undefined, boolean]>([
    ["is matches the same option", storage, { op: "is", value: "64gb" }, "64gb", true],
    ["is rejects another option", storage, { op: "is", value: "64gb" }, "128gb", false],
    ["is matches true", warranty, { op: "is", value: true }, true, true],
    ["is rejects false against true", warranty, { op: "is", value: true }, false, false],
    ["is matches false", warranty, { op: "is", value: false }, false, true],
    ["is is false when unanswered", warranty, { op: "is", value: false }, undefined, false],
    ["is_not matches another option", storage, { op: "is_not", value: "64gb" }, "128gb", true],
    ["is_not rejects the same option", storage, { op: "is_not", value: "64gb" }, "64gb", false],
    ["is_not is false when unanswered", storage, { op: "is_not", value: "64gb" }, undefined, false],
    ["is_any_of matches a listed option", storage, { op: "is_any_of", value: ["64gb", "128gb"] }, "128gb", true],
    ["is_any_of rejects an unlisted option", storage, { op: "is_any_of", value: ["64gb"] }, "128gb", false],
    ["is_any_of is false when unanswered", storage, { op: "is_any_of", value: ["64gb"] }, undefined, false],
    ["includes matches a chosen option", accessories, { op: "includes", value: "box" }, ["bill", "box"], true],
    ["includes rejects a missing option", accessories, { op: "includes", value: "box" }, ["bill"], false],
    ["includes is false for an empty choice", accessories, { op: "includes", value: "box" }, [], false],
    ["at_least matches the bound", battery, { op: "at_least", value: 80 }, 80, true],
    ["at_least rejects just below", battery, { op: "at_least", value: 80 }, 79.9, false],
    ["at_least is false for text", battery, { op: "at_least", value: 80 }, "90", false],
    ["at_most matches the bound", battery, { op: "at_most", value: 80 }, 80, true],
    ["at_most rejects just above", battery, { op: "at_most", value: 80 }, 81, false],
    ["at_most is false when unanswered", battery, { op: "at_most", value: 80 }, undefined, false],
    ["at_least compares dates", purchased, { op: "at_least", value: "2026-01-01" }, "2026-01-01", true],
    ["at_least rejects an earlier date", purchased, { op: "at_least", value: "2026-01-01" }, "2025-12-31", false],
    ["at_most compares dates", purchased, { op: "at_most", value: "2026-01-01" }, "2025-12-31", true],
    ["answered matches text", title, { op: "answered" }, "Pixel", true],
    ["answered rejects blank text", title, { op: "answered" }, "  ", false],
    ["answered matches false", warranty, { op: "answered" }, false, true],
    ["answered matches zero", battery, { op: "answered" }, 0, true],
    ["answered rejects an empty choice", accessories, { op: "answered" }, [], false],
    ["answered rejects a missing value", title, { op: "answered" }, undefined, false],
  ])("%s", (_, source, rule, value, expected) => {
    expect(shownWith(source, rule, value)).toBe(expected);
  });
});

describe("visibleFields", () => {
  const chain: CompiledSchema = {
    fields: [
      warranty,
      field("warranty_until", "date", {
        showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: true }] },
      }),
      field("warranty_card", "boolean", {
        showWhen: { match: "all", rules: [{ field: "warranty_until", op: "answered" }] },
      }),
      field("card_note", "text", {
        showWhen: { match: "all", rules: [{ field: "warranty_card", op: "is", value: true }] },
      }),
    ],
  };
  const full = { under_warranty: true, warranty_until: "2027-01-01", warranty_card: true, card_note: "x" };

  it("shows a whole chain when each link holds", () => {
    expect([...visibleFields(chain, full)]).toEqual(["under_warranty", "warranty_until", "warranty_card", "card_note"]);
  });

  it("collapses the whole chain when its root is switched off", () => {
    expect([...visibleFields(chain, { ...full, under_warranty: false })]).toEqual(["under_warranty"]);
  });

  it("collapses from the middle of a chain", () => {
    expect([...visibleFields(chain, { ...full, warranty_card: false })]).toEqual([
      "under_warranty",
      "warranty_until",
      "warranty_card",
    ]);
  });

  it("treats a hidden source as unanswered even for answered", () => {
    expect(visibleFields(chain, { under_warranty: false, warranty_until: "2027-01-01" }).has("warranty_card")).toBe(false);
  });

  it.each([
    ["all", { storage: "64gb", under_warranty: true }, true],
    ["all", { storage: "64gb", under_warranty: false }, false],
    ["any", { storage: "128gb", under_warranty: true }, true],
    ["any", { storage: "128gb", under_warranty: false }, false],
  ] as const)("combines rules with match %s for %j", (match, values, expected) => {
    const schema: CompiledSchema = {
      fields: [
        storage,
        warranty,
        field("target", "text", {
          showWhen: {
            match,
            rules: [
              { field: "storage", op: "is", value: "64gb" },
              { field: "under_warranty", op: "is", value: true },
            ],
          },
        }),
      ],
    };
    expect(visibleFields(schema, values).has("target")).toBe(expected);
  });

  it("hides a field whose rule source does not exist", () => {
    const schema: CompiledSchema = {
      fields: [field("target", "text", { showWhen: { match: "all", rules: [{ field: "ghost", op: "answered" }] } })],
    };
    expect(visibleFields(schema, { ghost: "x" }).size).toBe(0);
  });
});
