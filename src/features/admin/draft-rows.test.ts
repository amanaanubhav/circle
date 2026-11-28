import { describe, expect, it } from "vitest";
import type { DraftField } from "@/engine";
import { canMove, groupRows, moveRow, removeRow, rowErrors, ruleText } from "./draft-rows";

function row(key: string, label: string, extra: Partial<DraftField> = {}): DraftField {
  return {
    key,
    label,
    type: "text",
    config: {},
    retired: false,
    group: "Specifications",
    requirement: "optional",
    showWhen: null,
    allowedOptions: null,
    highlight: false,
    ...extra,
  };
}

const warranty = row("under_warranty", "Under warranty", { type: "boolean", group: "Condition" });
const expiry = row("warranty_expiry", "Warranty expiry date", {
  type: "date",
  group: "Condition",
  showWhen: { match: "all", rules: [{ field: "under_warranty", op: "is", value: true }] },
});
const storage = row("storage", "Storage", {
  type: "select",
  config: { options: [{ value: "128-gb", label: "128 GB" }, { value: "256-gb", label: "256 GB" }] },
});

describe("ruleText", () => {
  it("names the source field, the operator and the value", () => {
    expect(ruleText(expiry.showWhen!, [warranty, expiry])).toBe("Shown when Under warranty is Yes");
  });

  it("joins rules by all or any and reads option labels", () => {
    const condition = {
      match: "any" as const,
      rules: [
        { field: "storage", op: "is_any_of" as const, value: ["128-gb", "256-gb"] },
        { field: "under_warranty", op: "answered" as const },
      ],
    };
    expect(ruleText(condition, [storage, warranty])).toBe(
      "Shown when Storage is any of 128 GB or 256 GB or Under warranty is answered",
    );
  });
});

describe("groupRows", () => {
  it("keeps rows of a group together in first-seen order", () => {
    const rows = groupRows([warranty, storage, expiry]);
    expect(rows.map((r) => r.key)).toEqual(["under_warranty", "warranty_expiry", "storage"]);
  });
});

describe("moveRow", () => {
  it("swaps neighbours in the same group", () => {
    const brand = row("brand", "Brand");
    const result = moveRow([brand, storage], 1, -1);
    expect("rows" in result && result.rows.map((r) => r.key)).toEqual(["storage", "brand"]);
    expect(canMove([brand, storage, warranty], 1, 1)).toBe(false);
  });

  it("refuses to put a field above the field its rule depends on", () => {
    expect(moveRow([warranty, expiry], 1, -1)).toEqual({
      error: "Warranty expiry date depends on Under warranty, so it has to stay below it",
    });
    expect(moveRow([warranty, expiry], 0, 1)).toEqual({
      error: "Warranty expiry date depends on Under warranty, so it has to stay below it",
    });
  });
});

describe("removeRow", () => {
  it("removes a field that no rule uses", () => {
    expect(removeRow([warranty, expiry], 1)).toEqual({ rows: [warranty] });
  });

  it("refuses to remove a field that a later rule depends on", () => {
    expect(removeRow([warranty, expiry], 0)).toEqual({
      error: "Warranty expiry date depends on Under warranty. Edit the rule first.",
    });
  });
});

describe("rowErrors", () => {
  it("needs a group and at least one offered option", () => {
    expect(rowErrors(storage)).toEqual({});
    expect(rowErrors({ ...storage, allowedOptions: ["128-gb"] })).toEqual({});
    expect(rowErrors({ ...storage, group: "  ", allowedOptions: [] })).toEqual({
      group: "Enter the group",
      options: "Select at least one option",
    });
  });
});
