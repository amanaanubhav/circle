import { describe, expect, it } from "vitest";
import { checkCommon, commonPayload, emptyCommon, splitServerErrors } from "./common";

const good = {
  ...emptyCommon,
  condition: "lightly-used",
  title: "Apple iPhone 13, 128 GB",
  priceRupees: "32,000",
  locality: "Indiranagar",
  pinCode: "560038",
};

describe("checkCommon", () => {
  it("accepts a complete answer set", () => {
    expect(checkCommon(good)).toEqual({});
  });

  it("names every missing required answer", () => {
    expect(checkCommon(emptyCommon)).toEqual({
      condition: "Select the overall condition",
      title: "Enter a title",
      priceRupees: "Enter the price",
      locality: "Enter the locality",
      pinCode: "Enter the PIN code",
    });
  });

  it("holds the title to 5 to 80 characters", () => {
    expect(checkCommon({ ...good, title: "abcde" }).title).toBeUndefined();
    expect(checkCommon({ ...good, title: "abcd" }).title).toBe("Title must be at least 5 characters");
    expect(checkCommon({ ...good, title: "a".repeat(80) }).title).toBeUndefined();
    expect(checkCommon({ ...good, title: "a".repeat(81) }).title).toBe("Title must be 80 characters or fewer");
  });

  it("holds the price to whole rupees from 1 to 1 crore", () => {
    expect(checkCommon({ ...good, priceRupees: "1" }).priceRupees).toBeUndefined();
    expect(checkCommon({ ...good, priceRupees: "1,00,00,000" }).priceRupees).toBeUndefined();
    expect(checkCommon({ ...good, priceRupees: "10000001" }).priceRupees).toBe("Price must be between ₹1 and ₹1 crore");
    expect(checkCommon({ ...good, priceRupees: "0" }).priceRupees).toBe("Price must be between ₹1 and ₹1 crore");
    expect(checkCommon({ ...good, priceRupees: "99.50" }).priceRupees).toBe("Price must be a whole number of rupees");
  });

  it("needs the original price above the price", () => {
    expect(checkCommon({ ...good, originalPriceRupees: "32000" }).originalPriceRupees).toBe(
      "Original price must be higher than the price",
    );
    expect(checkCommon({ ...good, originalPriceRupees: "32001" }).originalPriceRupees).toBeUndefined();
  });

  it("holds the notes and the PIN code to the server's limits", () => {
    expect(checkCommon({ ...good, buyerNote: "a".repeat(500), description: "a".repeat(2000) })).toEqual({});
    expect(checkCommon({ ...good, buyerNote: "a".repeat(501) }).buyerNote).toBeDefined();
    expect(checkCommon({ ...good, description: "a".repeat(2001) }).description).toBeDefined();
    expect(checkCommon({ ...good, pinCode: "060038" }).pinCode).toBe("PIN code must be 6 digits, like 560038");
    expect(checkCommon({ ...good, pinCode: "56003" }).pinCode).toBe("PIN code must be 6 digits, like 560038");
  });
});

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
    expect(splitServerErrors({ "common.condition": "Select the condition" }, shown).step).toBe(1);
  });

  it("sends price and pickup errors to the price step", () => {
    expect(splitServerErrors({ "common.pinCode": "Enter a six-digit PIN code" }, shown)).toEqual({
      step: 2,
      attributes: {},
      common: { pinCode: "Enter a six-digit PIN code" },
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
