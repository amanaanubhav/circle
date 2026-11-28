import { describe, expect, it } from "vitest";
import { checkCommon } from "./check-common";

const good = {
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
    expect(checkCommon({})).toEqual({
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

  it("counts characters as Postgres does", () => {
    expect(checkCommon({ ...good, title: "\u{1F4F1}".repeat(80) }).title).toBeUndefined();
    expect(checkCommon({ ...good, title: "\u{1F4F1}".repeat(4) }).title).toBe("Title must be at least 5 characters");
  });

  it("holds the price to whole rupees from 1 to 1 crore", () => {
    expect(checkCommon({ ...good, priceRupees: "1" }).priceRupees).toBeUndefined();
    expect(checkCommon({ ...good, priceRupees: "1,00,00,000" }).priceRupees).toBeUndefined();
    expect(checkCommon({ ...good, priceRupees: "10000001" }).priceRupees).toBe("Price must be between ₹1 and ₹1 crore");
    expect(checkCommon({ ...good, priceRupees: "0" }).priceRupees).toBe("Price must be between ₹1 and ₹1 crore");
    expect(checkCommon({ ...good, priceRupees: "99.50" }).priceRupees).toBe("Price must be a whole number of rupees");
  });

  it("reads prices sent as numbers, as the API receives them", () => {
    expect(checkCommon({ ...good, priceRupees: 32000, originalPriceRupees: 69900 })).toEqual({});
    expect(checkCommon({ ...good, priceRupees: 99.5 }).priceRupees).toBe("Price must be a whole number of rupees");
  });

  it("needs the original price above the price", () => {
    expect(checkCommon({ ...good, originalPriceRupees: "32000" }).originalPriceRupees).toBe(
      "Original price must be higher than the price",
    );
    expect(checkCommon({ ...good, originalPriceRupees: "32001" }).originalPriceRupees).toBeUndefined();
  });

  it("holds the notes and the PIN code to the server's limits", () => {
    expect(checkCommon({ ...good, buyerNote: "a".repeat(500), description: "a".repeat(2000) })).toEqual({});
    expect(checkCommon({ ...good, buyerNote: "a".repeat(501) }).buyerNote).toBe("Your note must be 500 characters or fewer");
    expect(checkCommon({ ...good, description: "a".repeat(2001) }).description).toBe(
      "Description must be 2,000 characters or fewer",
    );
    expect(checkCommon({ ...good, pinCode: "060038" }).pinCode).toBe("PIN code must be 6 digits, like 560038");
    expect(checkCommon({ ...good, pinCode: "56003" }).pinCode).toBe("PIN code must be 6 digits, like 560038");
  });
});
