import type { ConditionGrade } from "@/features/listing/conditions";
import { rupees } from "@/lib/check-common";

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

export const itemKeys: CommonKey[] = ["condition", "buyerNote"];
export const priceKeys: CommonKey[] = ["title", "description", "priceRupees", "originalPriceRupees", "locality", "pinCode"];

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
