import type { Condition, Requirement } from "../../src/engine/types";

export type SeedAssignment = {
  field: string;
  group: string;
  requirement: Requirement;
  showWhen?: Condition;
  allowedOptions?: string[];
  highlight?: boolean;
};

export type SeedCategory = {
  slug: string;
  name: string;
  group: string;
  position: number;
  titlePattern?: string;
  assignments: SeedAssignment[];
};

const specs = "Specifications";
const condition = "Condition";
const included = "What's included";

const furnitureBrands = ["royaloak", "home-centre", "wakefit", "urban-ladder", "pepperfry", "damro", "ikea", "other"];

function whenYes(field: string): Condition {
  return { match: "all", rules: [{ field, op: "is", value: true }] };
}

const phoneAssignments: SeedAssignment[] = [
  {
    field: "brand",
    group: specs,
    requirement: "required",
    allowedOptions: ["apple", "samsung", "oneplus", "oppo", "xiaomi", "vivo", "nothing", "poco", "other"],
  },
  { field: "model", group: specs, requirement: "required" },
  {
    field: "storage",
    group: specs,
    requirement: "required",
    allowedOptions: ["32-gb", "64-gb", "128-gb", "256-gb", "512-gb", "1-tb"],
    highlight: true,
  },
  {
    field: "ram",
    group: specs,
    requirement: "recommended",
    allowedOptions: ["2-gb", "3-gb", "4-gb", "6-gb", "8-gb", "12-gb", "16-gb"],
  },
  { field: "os", group: specs, requirement: "optional", allowedOptions: ["ios", "android"] },
  { field: "color", group: specs, requirement: "optional" },
  { field: "battery_health", group: condition, requirement: "recommended", highlight: true },
  { field: "purchase_year", group: condition, requirement: "recommended" },
  { field: "under_warranty", group: condition, requirement: "required" },
  { field: "warranty_expiry", group: condition, requirement: "required", showWhen: whenYes("under_warranty") },
  { field: "repairs_done", group: condition, requirement: "recommended" },
  { field: "repair_details", group: condition, requirement: "required", showWhen: whenYes("repairs_done") },
  { field: "original_box", group: included, requirement: "recommended" },
  { field: "original_bill", group: included, requirement: "recommended" },
  { field: "accessories", group: included, requirement: "optional" },
];

export const categories: SeedCategory[] = [
  {
    slug: "mobile-phones",
    name: "Mobile phones",
    group: "Phones",
    position: 1,
    titlePattern: "{brand} {model}, {storage}",
    assignments: phoneAssignments,
  },
  {
    slug: "laptops",
    name: "Laptops",
    group: "Laptops",
    position: 2,
    titlePattern: "{brand} {model}, {ram} RAM",
    assignments: [
      {
        field: "brand",
        group: specs,
        requirement: "required",
        allowedOptions: ["apple", "lenovo", "hp", "dell", "asus", "samsung", "other"],
      },
      { field: "model", group: specs, requirement: "required" },
      { field: "processor", group: specs, requirement: "required" },
      {
        field: "ram",
        group: specs,
        requirement: "required",
        allowedOptions: ["4-gb", "6-gb", "8-gb", "12-gb", "16-gb", "32-gb", "64-gb"],
        highlight: true,
      },
      {
        field: "storage",
        group: specs,
        requirement: "required",
        allowedOptions: ["128-gb", "256-gb", "512-gb", "1-tb", "2-tb"],
        highlight: true,
      },
      { field: "graphics_card", group: specs, requirement: "optional" },
      { field: "screen_size", group: specs, requirement: "recommended" },
      { field: "os", group: specs, requirement: "optional", allowedOptions: ["macos", "windows", "linux", "chromeos"] },
      { field: "battery_health", group: condition, requirement: "recommended" },
      { field: "purchase_year", group: condition, requirement: "recommended" },
      { field: "under_warranty", group: condition, requirement: "required" },
      { field: "warranty_expiry", group: condition, requirement: "required", showWhen: whenYes("under_warranty") },
      { field: "original_bill", group: included, requirement: "recommended" },
      { field: "accessories", group: included, requirement: "optional", allowedOptions: ["charger", "case"] },
    ],
  },
  {
    slug: "headphones",
    name: "Headphones",
    group: "Electronics",
    position: 3,
    assignments: [
      {
        field: "brand",
        group: specs,
        requirement: "required",
        allowedOptions: ["apple", "samsung", "oneplus", "nothing", "sony", "bose", "jbl", "boat", "other"],
      },
      { field: "model", group: specs, requirement: "required" },
      { field: "headphone_type", group: specs, requirement: "required", highlight: true },
      { field: "noise_cancelling", group: specs, requirement: "recommended", highlight: true },
      { field: "color", group: specs, requirement: "optional" },
      { field: "under_warranty", group: condition, requirement: "required" },
      { field: "warranty_expiry", group: condition, requirement: "required", showWhen: whenYes("under_warranty") },
      { field: "original_box", group: included, requirement: "optional" },
      { field: "original_bill", group: included, requirement: "optional" },
    ],
  },
  {
    slug: "tablets",
    name: "Tablets",
    group: "Electronics",
    position: 4,
    assignments: phoneAssignments,
  },
  {
    slug: "sofas",
    name: "Sofas",
    group: "Home Furniture",
    position: 5,
    titlePattern: "{seating_capacity} seater {sofa_type}",
    assignments: [
      { field: "sofa_type", group: specs, requirement: "required" },
      { field: "seating_capacity", group: specs, requirement: "required", highlight: true },
      {
        field: "upholstery",
        group: specs,
        requirement: "required",
        allowedOptions: ["fabric", "leather", "velvet", "faux-leather-rexine"],
        highlight: true,
      },
      { field: "brand", group: specs, requirement: "optional", allowedOptions: furnitureBrands },
      { field: "dimensions", group: specs, requirement: "required" },
      { field: "pet_friendly", group: specs, requirement: "optional" },
      { field: "purchase_year", group: condition, requirement: "recommended" },
      { field: "damage", group: condition, requirement: "required" },
      { field: "damage_details", group: condition, requirement: "required", showWhen: whenYes("damage") },
    ],
  },
  {
    slug: "beds",
    name: "Beds",
    group: "Home Furniture",
    position: 6,
    assignments: [
      { field: "bed_size", group: specs, requirement: "required", highlight: true },
      { field: "frame_material", group: specs, requirement: "required" },
      { field: "bed_storage", group: specs, requirement: "recommended", highlight: true },
      { field: "mattress_included", group: specs, requirement: "required" },
      { field: "dimensions", group: specs, requirement: "recommended" },
      { field: "brand", group: specs, requirement: "optional", allowedOptions: furnitureBrands },
      { field: "purchase_year", group: condition, requirement: "recommended" },
      { field: "damage", group: condition, requirement: "required" },
      { field: "damage_details", group: condition, requirement: "required", showWhen: whenYes("damage") },
    ],
  },
  {
    slug: "office-chairs",
    name: "Office chairs",
    group: "Home Office",
    position: 7,
    assignments: [
      { field: "brand", group: specs, requirement: "optional", allowedOptions: furnitureBrands },
      {
        field: "upholstery",
        group: specs,
        requirement: "required",
        allowedOptions: ["fabric", "mesh", "leather", "faux-leather-rexine"],
      },
      { field: "adjustable_height", group: specs, requirement: "required", highlight: true },
      { field: "armrests", group: specs, requirement: "recommended", highlight: true },
      { field: "purchase_year", group: condition, requirement: "recommended" },
      { field: "damage", group: condition, requirement: "required" },
      { field: "damage_details", group: condition, requirement: "required", showWhen: whenYes("damage") },
    ],
  },
  {
    slug: "washing-machines",
    name: "Washing machines",
    group: "Appliances",
    position: 8,
    assignments: [
      {
        field: "brand",
        group: specs,
        requirement: "required",
        allowedOptions: ["lg", "samsung", "whirlpool", "bosch", "ifb", "other"],
      },
      { field: "model", group: specs, requirement: "recommended" },
      { field: "capacity_kg", group: specs, requirement: "required", highlight: true },
      { field: "load_type", group: specs, requirement: "required", highlight: true },
      { field: "wash_program", group: specs, requirement: "required" },
      { field: "purchase_year", group: condition, requirement: "recommended" },
      { field: "under_warranty", group: condition, requirement: "required" },
      { field: "warranty_expiry", group: condition, requirement: "required", showWhen: whenYes("under_warranty") },
      { field: "original_bill", group: included, requirement: "recommended" },
    ],
  },
];
