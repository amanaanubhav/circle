import type { FieldType, Requirement } from "@/engine";

export const typeLabels: Record<FieldType, string> = {
  text: "Short text",
  textarea: "Long text",
  number: "Number",
  select: "Dropdown",
  radio: "Radios",
  multiselect: "Checkboxes",
  date: "Date",
  boolean: "Yes or no",
  dimensions: "Dimensions",
};

export const requirementLabels: Record<Requirement, string> = {
  required: "Required",
  recommended: "Recommended",
  optional: "Optional",
};
