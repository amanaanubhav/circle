import type { ConditionGrade } from "@/features/listing/conditions";

export type Common = {
  condition: string;
  buyerNote: string;
  title: string;
  description: string;
  priceRupees: string;
  originalPriceRupees: string;
  locality: string;
  pinCode: string;
};

export type CommonKey = keyof Common;
export type CommonErrors = Record<string, string>;

export const emptyCommon: Common = {
  condition: "",
  buyerNote: "",
  title: "",
  description: "",
  priceRupees: "",
  originalPriceRupees: "",
  locality: "",
  pinCode: "",
};

export const CITY = "Bengaluru";
export const BUYER_NOTE_MAX = 500;
export const DESCRIPTION_MAX = 2000;
const MAX_RUPEES = 10_000_000;

export const itemKeys: CommonKey[] = ["condition", "buyerNote"];
export const priceKeys: CommonKey[] = ["title", "description", "priceRupees", "originalPriceRupees", "locality", "pinCode"];

export function rupees(text: string): number | undefined {
  const digits = text.replace(/[\s,]/g, "");
  return /^\d{1,9}$/.test(digits) ? Number(digits) : undefined;
}

function checkRupees(label: string, text: string): string | undefined {
  const value = rupees(text);
  if (value === undefined) return `${label} must be a whole number of rupees`;
  if (value < 1 || value > MAX_RUPEES) return `${label} must be between ₹1 and ₹1 crore`;
}

// Mirrors createListingInput in src/server/listings/create.ts, which stays the authority.
export function checkCommon(common: Common): CommonErrors {
  const errors: CommonErrors = {};
  const title = common.title.trim().length;
  const locality = common.locality.trim().length;
  if (!common.condition) errors.condition = "Select the overall condition";
  if (common.buyerNote.trim().length > BUYER_NOTE_MAX) {
    errors.buyerNote = `Your note must be ${BUYER_NOTE_MAX} characters or fewer`;
  }
  if (title === 0) errors.title = "Enter a title";
  else if (title < 5) errors.title = "Title must be at least 5 characters";
  else if (title > 80) errors.title = "Title must be 80 characters or fewer";
  if (common.description.trim().length > DESCRIPTION_MAX) {
    errors.description = "Description must be 2,000 characters or fewer";
  }
  if (!common.priceRupees.trim()) errors.priceRupees = "Enter the price";
  else {
    const problem = checkRupees("Price", common.priceRupees);
    if (problem) errors.priceRupees = problem;
  }
  if (common.originalPriceRupees.trim()) {
    const original = rupees(common.originalPriceRupees);
    const price = rupees(common.priceRupees);
    const problem = checkRupees("Original price", common.originalPriceRupees);
    if (problem) errors.originalPriceRupees = problem;
    else if (original !== undefined && price !== undefined && original <= price) {
      errors.originalPriceRupees = "Original price must be higher than the price";
    }
  }
  if (locality === 0) errors.locality = "Enter the locality";
  else if (locality < 2 || locality > 60) errors.locality = "Locality must be between 2 and 60 characters";
  if (!common.pinCode.trim()) errors.pinCode = "Enter the PIN code";
  else if (!/^[1-9][0-9]{5}$/.test(common.pinCode.trim())) errors.pinCode = "PIN code must be 6 digits, like 560038";
  return errors;
}

export function commonPayload(common: Common) {
  const original = rupees(common.originalPriceRupees);
  return {
    title: common.title.trim(),
    description: common.description.trim(),
    priceRupees: rupees(common.priceRupees),
    ...(original === undefined ? {} : { originalPriceRupees: original }),
    condition: common.condition as ConditionGrade,
    buyerNote: common.buyerNote.trim(),
    locality: common.locality.trim(),
    city: CITY,
    pinCode: common.pinCode.trim(),
  };
}

export type ServerErrors = { step: 1 | 2 | 3; attributes: Record<string, string>; common: CommonErrors; unplaced: string[] };

// The API keys errors as common.title or attributes.battery_health; errors on both steps stay on the check page,
// which shows every row's error.
export function splitServerErrors(fields: Record<string, string>, shown: Set<string>): ServerErrors {
  const attributes: Record<string, string> = {};
  const common: CommonErrors = {};
  const unplaced: string[] = [];
  for (const [path, message] of Object.entries(fields)) {
    const [group, key] = path.split(".");
    if (group === "attributes" && shown.has(key)) attributes[key] = message;
    else if (group === "common" && Object.hasOwn(emptyCommon, key)) common[key] = message;
    else unplaced.push(message);
  }
  const item = Object.keys(attributes).length > 0 || itemKeys.some((key) => key in common);
  const price = priceKeys.some((key) => key in common);
  return { step: item && !price ? 1 : price && !item ? 2 : 3, attributes, common, unplaced };
}
