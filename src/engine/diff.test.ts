import { describe, expect, it } from "vitest";
import { diff, isAffected } from "./diff";
import { field, storageOptions } from "./test-fields";
import type { ChangeClass, CompiledField, CompiledSchema } from "./types";

const storage = field("storage", "select", { options: storageOptions });
const battery = field("battery_health", "number", { unit: "%", limits: { min: 0, max: 100 } });
const warranty = field("under_warranty", "boolean");
const expiry = field("warranty_expiry", "date", {
  showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: true }] },
});
const live: CompiledSchema = { fields: [storage, battery, warranty, expiry] };

function replace(key: string, changes: Partial<CompiledField>): CompiledSchema {
  return { fields: live.fields.map((f) => (f.key === key ? { ...f, ...changes } : f)) };
}

function summarise(draft: CompiledSchema): [ChangeClass, string][] {
  return diff(live, draft).map((c) => [c.class, c.summary]);
}

describe("diff", () => {
  it.each<[string, CompiledSchema, [ChangeClass, string][]]>([
    ["nothing changed", live, []],
    [
      "add an optional field",
      { fields: [...live.fields, field("colour", "text")] },
      [["safe", "Colour was added"]],
    ],
    [
      "add a recommended field",
      { fields: [...live.fields, field("colour", "text", { requirement: "recommended" })] },
      [["safe", "Colour was added"]],
    ],
    ["edit a label", replace("storage", { label: "Storage size" }), [["safe", "Storage is now called Storage size"]]],
    ["edit help text", replace("storage", { help: "As printed on the box" }), [["safe", "Storage help text changed"]]],
    ["edit a placeholder", replace("battery_health", { placeholder: "85" }), [["safe", "Battery health placeholder changed"]]],
    ["move to another group", replace("storage", { group: "specs" }), [["safe", "Storage moved to specs"]]],
    [
      "reorder fields",
      { fields: [battery, storage, warranty, expiry] },
      [["safe", "Fields were reordered"]],
    ],
    ["switch select to radio", replace("storage", { type: "radio" }), [["safe", "Storage now shows as radio buttons"]]],
    [
      "add an option",
      replace("storage", { options: [...storageOptions, { value: "256gb", label: "256 GB" }] }),
      [["safe", "Storage option 256 GB was added"]],
    ],
    [
      "loosen a limit",
      replace("battery_health", { limits: { min: 0, max: 120 } }),
      [["safe", "Battery health maximum is now 120"]],
    ],
    ["remove a limit", replace("battery_health", { limits: { min: 0 } }), [["safe", "Battery health has no maximum now"]]],
    [
      "required to recommended",
      { fields: live.fields.map((f) => (f.key === "storage" ? { ...f, requirement: "recommended" } : f)) },
      [["safe", "Storage is now recommended"]],
    ],
    [
      "add a required field",
      { fields: [...live.fields, field("imei", "text", { requirement: "required" })] },
      [["new_only", "Imei was added as a required field"]],
    ],
    ["optional to required", replace("battery_health", { requirement: "required" }), [["new_only", "Battery health is now required"]]],
    ["change a default", replace("storage", { default: "64gb" }), [["safe", "Storage default changed"]]],
    ["change a highlight flag", replace("storage", { highlight: true }), [["safe", "Storage is now highlighted"]]],
    [
      "remove an option in use from the allowed options",
      replace("storage", { options: storageOptions.filter((o) => o.value !== "128gb") }),
      [["new_only", "Storage option 128 GB was removed"]],
    ],
    [
      "remove a rule",
      replace("warranty_expiry", { showWhen: undefined }),
      [["safe", "Warranty expiry is now always asked"]],
    ],
    [
      "remove a field",
      { fields: [storage, warranty, expiry] },
      [["new_only", "Battery health was removed"]],
    ],
    [
      "change something the classifier does not know",
      replace("storage", { pattern: "^[a-z]+$" } as Partial<CompiledField>),
      [["new_only", "Storage changed"]],
    ],
    [
      "raise a minimum",
      replace("battery_health", { limits: { min: 10, max: 100 } }),
      [["new_only", "Battery health minimum is now 10"]],
    ],
    [
      "require whole numbers",
      replace("battery_health", { limits: { min: 0, max: 100, integer: true } }),
      [["new_only", "Battery health now takes whole numbers only"]],
    ],
    ["narrow a date range", replace("warranty_expiry", { limits: { range: "future" } }), [["new_only", "Warranty expiry range is now future"]]],
    [
      "retire an option",
      replace("storage", { options: storageOptions.map((o) => (o.value === "64gb" ? { ...o, retired: true } : o)) }),
      [["new_only", "Storage option 64 GB was retired"]],
    ],
    [
      "add a show-when rule",
      replace("battery_health", { showWhen: { match: "all", rules: [{ field: "storage", op: "is", value: "64gb" }] } }),
      [["new_only", "Battery health is now asked only when its rule holds"]],
    ],
    [
      "change a show-when rule",
      replace("warranty_expiry", { showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: false }] } }),
      [["new_only", "Warranty expiry show-when rule changed"]],
    ],
    ["change a field's type", replace("battery_health", { type: "text", kind: "string" }), [["blocked", "Battery health changed type; make a new field instead"]]],
    [
      "retire a field a rule refers to",
      { fields: [storage, battery, expiry] },
      [["blocked", "Warranty expiry has a rule on Under warranty; edit the rule first"]],
    ],
    ["change a unit", replace("battery_health", { unit: "points" }), [["new_only", "Battery health unit is now points"]]],
  ])("classifies: %s", (_, draft, expected) => {
    expect(summarise(draft)).toEqual(expected);
  });

  it("blocks retiring an option a rule refers to", () => {
    const draft: CompiledSchema = {
      fields: [
        { ...storage, options: storageOptions.map((o) => (o.value === "64gb" ? { ...o, retired: true } : o)) },
        field("note", "text", { showWhen: { match: "any", rules: [{ field: "storage", op: "is_any_of", value: ["64gb"] }] } }),
      ],
    };
    expect(diff({ fields: [storage, field("note", "text")] }, draft).map((c) => [c.class, c.summary])).toEqual([
      ["blocked", "Note has a rule on Storage option 64 GB; edit the rule first"],
      ["new_only", "Note is now asked only when its rule holds"],
    ]);
  });

  it("treats dropping one rule of an all condition as safe", () => {
    const rules = [
      { field: "under_warranty", op: "is" as const, value: true },
      { field: "storage", op: "is" as const, value: "64gb" },
    ];
    const before = { fields: [storage, warranty, { ...expiry, showWhen: { match: "all" as const, rules } }] };
    const after = { fields: [storage, warranty, { ...expiry, showWhen: { match: "all" as const, rules: rules.slice(0, 1) } }] };
    expect(diff(before, after).map((c) => c.class)).toEqual(["safe"]);
    const anyBefore = { fields: [storage, warranty, { ...expiry, showWhen: { match: "any" as const, rules } }] };
    const anyAfter = { fields: [storage, warranty, { ...expiry, showWhen: { match: "any" as const, rules: rules.slice(0, 1) } }] };
    expect(diff(anyBefore, anyAfter).map((c) => c.class)).toEqual(["new_only"]);
  });

  it("lists every field of a first version", () => {
    expect(diff(null, { fields: [storage, { ...battery, requirement: "required" }] }).map((c) => c.class)).toEqual([
      "safe",
      "new_only",
    ]);
  });
});

describe("isAffected", () => {
  function affected(draft: CompiledSchema, attributes: Record<string, unknown>): boolean {
    const [change] = diff(live, draft);
    return isAffected(change, attributes);
  }

  it.each<[string, CompiledSchema, Record<string, unknown>, boolean]>([
    ["a listing without the newly required value", replace("battery_health", { requirement: "required" }), {}, true],
    ["a listing with the newly required value", replace("battery_health", { requirement: "required" }), { battery_health: 90 }, false],
    ["a value past a tightened limit", replace("battery_health", { limits: { min: 0, max: 90 } }), { battery_health: 95 }, true],
    ["a value inside a tightened limit", replace("battery_health", { limits: { min: 0, max: 90 } }), { battery_health: 90 }, false],
    ["a listing with the retired option", replace("storage", { options: storageOptions.map((o) => ({ ...o, retired: true })) }), { storage: "64gb" }, true],
    ["a listing with a value for a removed field", { fields: [storage, warranty, expiry] }, { battery_health: 80 }, true],
    ["a listing without a value for a removed field", { fields: [storage, warranty, expiry] }, { storage: "64gb" }, false],
    ["a past date when the range narrows", replace("warranty_expiry", { limits: { range: "future" } }), { warranty_expiry: "2020-01-01" }, false],
    ["any listing for a field reorder", { fields: [battery, storage, warranty, expiry] }, { storage: "1tb" }, false],
  ])("counts %s as %s", (_, draft, attributes, expected) => {
    expect(affected(draft, attributes)).toBe(expected);
  });

  it("says whether affected listings have no answer or use a retired option", () => {
    const [required] = diff(live, replace("battery_health", { requirement: "required" }));
    const [retired] = diff(live, replace("storage", { options: storageOptions.map((o) => ({ ...o, retired: o.retired || o.value === "64gb" })) }));
    const [tightened] = diff(live, replace("battery_health", { limits: { min: 0, max: 90 } }));
    expect([required.affects, retired.affects, tightened.affects]).toEqual(["unanswered", "option", undefined]);
  });
});
