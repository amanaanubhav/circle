import { MAX_BUYER_NOTE, MAX_DESCRIPTION, MAX_RUPEES } from "./limits";

export function rupees(text: string): number | undefined {
  const digits = text.replace(/[\s,]/g, "");
  return /^\d{1,9}$/.test(digits) ? Number(digits) : undefined;
}

function checkRupees(label: string, text: string): string | undefined {
  const value = rupees(text);
  if (value === undefined) return `${label} must be a whole number of rupees`;
  if (value < 1 || value > MAX_RUPEES) return `${label} must be between ₹1 and ₹1 crore`;
}

// The sell form and the listings API both word their errors here, so a message reads the same from either side.
export function checkCommon(common: Record<string, unknown>): Record<string, string> {
  const text = (key: string) => {
    const value = common[key];
    return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
  };
  // Postgres counts code points, not UTF-16 units.
  const length = (key: string) => [...text(key)].length;
  const errors: Record<string, string> = {};
  const title = length("title");
  const locality = length("locality");
  if (!text("condition")) errors.condition = "Select the overall condition";
  if (length("buyerNote") > MAX_BUYER_NOTE) {
    errors.buyerNote = `Your note must be ${MAX_BUYER_NOTE} characters or fewer`;
  }
  if (title === 0) errors.title = "Enter a title";
  else if (title < 5) errors.title = "Title must be at least 5 characters";
  else if (title > 80) errors.title = "Title must be 80 characters or fewer";
  if (length("description") > MAX_DESCRIPTION) {
    errors.description = "Description must be 2,000 characters or fewer";
  }
  if (!text("priceRupees")) errors.priceRupees = "Enter the price";
  else {
    const problem = checkRupees("Price", text("priceRupees"));
    if (problem) errors.priceRupees = problem;
  }
  if (text("originalPriceRupees")) {
    const original = rupees(text("originalPriceRupees"));
    const price = rupees(text("priceRupees"));
    const problem = checkRupees("Original price", text("originalPriceRupees"));
    if (problem) errors.originalPriceRupees = problem;
    else if (original !== undefined && price !== undefined && original <= price) {
      errors.originalPriceRupees = "Original price must be higher than the price";
    }
  }
  if (locality === 0) errors.locality = "Enter the locality";
  else if (locality < 2 || locality > 60) errors.locality = "Locality must be between 2 and 60 characters";
  if (!text("pinCode")) errors.pinCode = "Enter the PIN code";
  else if (!/^[1-9][0-9]{5}$/.test(text("pinCode"))) errors.pinCode = "PIN code must be 6 digits, like 560038";
  return errors;
}
