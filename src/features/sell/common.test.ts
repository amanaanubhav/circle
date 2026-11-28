import { describe, expect, it } from "vitest";
import { commonPayload, emptyCommon, splitServerErrors } from "./common";

const good = {
  ...emptyCommon,
  condition: "lightly-used",
  title: "Apple iPhone 13, 128 GB",
  priceRupees: "32,000",
  locality: "Indiranagar",
  pinCode: "560038",
};

describe("commonPayload", () => {
  it("sends whole rupees, the fixed city and no original price when it is blank", () => {
    expect(commonPayload(good)).toEqual({
      title: "Apple iPhone 13, 128 GB",
      description: "",
      priceRupees: 32000,
      condition: "lightly-used",
      buyerNote: "",
      locality: "Indiranagar",
      city: "Bengaluru",
      pinCode: "560038",
    });
  });
});

describe("splitServerErrors", () => {
  const shown = new Set(["battery_health"]);

  it("sends attribute errors and the condition to the item step", () => {
    expect(splitServerErrors({ "attributes.battery_health": "Enter the battery health", "common.buyerNote": "Too long" }, shown)).toEqual({
      step: 1,
      attributes: { battery_health: "Enter the battery health" },
      common: { buyerNote: "Too long" },
      unplaced: [],
    });
    expect(splitServerErrors({ "common.condition": "Select the overall condition" }, shown).step).toBe(1);
  });

  it("sends price and pickup errors to the price step", () => {
    expect(splitServerErrors({ "common.pinCode": "Enter the PIN code" }, shown)).toEqual({
      step: 2,
      attributes: {},
      common: { pinCode: "Enter the PIN code" },
      unplaced: [],
    });
  });

  it("stays on the check page when the errors belong to both steps", () => {
    const split = splitServerErrors({ "attributes.battery_health": "Enter the battery health", "common.title": "Too short" }, shown);
    expect(split.step).toBe(3);
    expect(split.common).toEqual({ title: "Too short" });
  });

  it("keeps apart the messages that have no field on the form", () => {
    const split = splitServerErrors(
      { attributes: "These details are too long to save", "attributes.warranty_expiry": "Enter the date", "common.city": "Enter a city" },
      shown,
    );
    expect(split).toEqual({
      step: 3,
      attributes: {},
      common: {},
      unplaced: ["These details are too long to save", "Enter the date", "Enter a city"],
    });
  });
});
