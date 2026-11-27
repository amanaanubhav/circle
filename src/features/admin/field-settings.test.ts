import { describe, expect, it } from "vitest";
import { keyFrom, settingsOf, settingsText, toConfig } from "./field-settings";

describe("settingsOf", () => {
  it("offers only what the type supports and locks unit and integer once created", () => {
    expect(settingsOf("number", false)).toEqual(["help", "placeholder", "unit", "integer", "min", "max"]);
    expect(settingsOf("number", true)).toEqual(["help", "placeholder", "min", "max"]);
    expect(settingsOf("boolean", false)).toEqual(["help"]);
  });
});

describe("toConfig", () => {
  it("parses numbers, drops blanks and ignores settings the type lacks", () => {
    const { config, errors } = toConfig(
      "number",
      { help: " Shown in Settings ", unit: "%", integer: "true", min: "0", max: "100", placeholder: "", maxLength: "9" },
      false,
    );
    expect(errors).toEqual({});
    expect(config).toEqual({ help: "Shown in Settings", unit: "%", integer: true, min: 0, max: 100 });
  });

  it("names the setting that is not a number", () => {
    expect(toConfig("text", { maxLength: "1.5" }, false).errors).toEqual({
      maxLength: "Most characters must be a whole number",
    });
    expect(toConfig("number", { min: "low" }, false).errors).toEqual({ min: "Lowest value must be a number" });
  });

  it("keeps only a past or future date range", () => {
    expect(toConfig("date", { range: "future" }, false).config).toEqual({ range: "future" });
    expect(toConfig("date", { range: "any" }, false).config).toEqual({});
  });

  it("round-trips an existing config", () => {
    const config = { help: "In cm", max: 300 };
    expect(toConfig("dimensions", settingsText(config), true).config).toEqual(config);
  });
});

describe("keyFrom", () => {
  it("makes a key from the label and steps past taken keys", () => {
    expect(keyFrom("Battery health", new Set())).toBe("battery_health");
    expect(keyFrom("RAM", new Set(["ram", "ram_2"]))).toBe("ram_3");
    expect(keyFrom("4K support", new Set())).toBe("field_4k_support");
  });
});
