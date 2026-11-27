import type { FieldConfig, FieldType, Option } from "../../src/engine/types";

export type SeedField = { key: string; label: string; type: FieldType; config: FieldConfig };

function options(...labels: string[]): Option[] {
  return labels.map((label) => ({
    value: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    label,
  }));
}

export const fields: SeedField[] = [
  {
    key: "brand",
    label: "Brand",
    type: "select",
    config: {
      options: options(
        "Apple", "Samsung", "OnePlus", "Oppo", "Xiaomi", "Vivo", "Nothing", "Poco", "Lenovo", "HP", "Dell",
        "Asus", "Sony", "Bose", "JBL", "boAt", "Royaloak", "Home Centre", "Wakefit", "Urban Ladder", "Pepperfry",
        "Damro", "IKEA", "LG", "Whirlpool", "Bosch", "IFB", "Other",
      ),
    },
  },
  { key: "model", label: "Model", type: "text", config: { minLength: 2, maxLength: 60, placeholder: "Galaxy S23" } },
  {
    key: "storage",
    label: "Storage",
    type: "select",
    config: { options: options("16 GB", "32 GB", "64 GB", "128 GB", "256 GB", "512 GB", "1 TB", "2 TB") },
  },
  {
    key: "ram",
    label: "RAM",
    type: "select",
    config: { options: options("2 GB", "3 GB", "4 GB", "6 GB", "8 GB", "12 GB", "16 GB", "32 GB", "64 GB") },
  },
  {
    key: "os",
    label: "Operating system",
    type: "select",
    config: { options: options("iOS", "Android", "macOS", "Windows", "Linux", "ChromeOS") },
  },
  { key: "processor", label: "Processor", type: "text", config: { maxLength: 60, placeholder: "Intel Core i5-1235U" } },
  { key: "graphics_card", label: "Graphics card", type: "text", config: { maxLength: 60 } },
  { key: "screen_size", label: "Screen size", type: "number", config: { unit: "in", min: 7, max: 20 } },
  {
    key: "battery_health",
    label: "Battery health",
    type: "number",
    config: { unit: "%", integer: true, min: 0, max: 100 },
  },
  { key: "color", label: "Colour", type: "text", config: { maxLength: 30 } },
  { key: "purchase_year", label: "Year of purchase", type: "number", config: { integer: true, min: 2000, max: 2026 } },
  { key: "original_box", label: "Original box", type: "boolean", config: {} },
  { key: "original_bill", label: "Original bill", type: "boolean", config: {} },
  { key: "under_warranty", label: "Under warranty", type: "boolean", config: {} },
  { key: "warranty_expiry", label: "Warranty expiry date", type: "date", config: { range: "future" } },
  {
    key: "accessories",
    label: "Accessories included",
    type: "multiselect",
    config: { options: options("Charger", "Cable", "Earphones", "Case", "Screen guard") },
  },
  { key: "repairs_done", label: "Any repairs done", type: "boolean", config: {} },
  { key: "repair_details", label: "What was repaired", type: "textarea", config: { minLength: 10, maxLength: 500 } },
  {
    key: "headphone_type",
    label: "Type",
    type: "select",
    config: { options: options("Wireless earbuds", "Wireless over-ear", "Wired in-ear", "Wired over-ear") },
  },
  { key: "noise_cancelling", label: "Noise cancelling", type: "boolean", config: {} },
  {
    key: "upholstery",
    label: "Material / Upholstery",
    type: "select",
    config: { options: options("Fabric", "Leather", "Velvet", "Faux leather / Rexine", "Mesh") },
  },
  {
    key: "sofa_type",
    label: "Sofa type",
    type: "select",
    config: {
      options: options("Standard sofa", "Sectional / L-shaped", "Sofa bed", "Recliner", "Chaise / lounge"),
    },
  },
  {
    key: "seating_capacity",
    label: "Seating capacity",
    type: "number",
    config: { unit: "seats", integer: true, min: 1, max: 12 },
  },
  { key: "pet_friendly", label: "Pet friendly", type: "boolean", config: {} },
  { key: "dimensions", label: "Dimensions", type: "dimensions", config: { unit: "cm", max: 500 } },
  { key: "damage", label: "Any stains or tears", type: "boolean", config: {} },
  { key: "damage_details", label: "Describe the damage", type: "textarea", config: { minLength: 10, maxLength: 500 } },
  { key: "bed_size", label: "Bed size", type: "radio", config: { options: options("Single", "Double", "Queen", "King") } },
  {
    key: "bed_storage",
    label: "Storage",
    type: "select",
    config: { options: options("None", "Box", "Hydraulic", "Drawers") },
  },
  {
    key: "frame_material",
    label: "Frame material",
    type: "select",
    config: { options: options("Solid wood", "Engineered wood", "Metal") },
  },
  { key: "mattress_included", label: "Mattress included", type: "boolean", config: {} },
  { key: "adjustable_height", label: "Adjustable height", type: "boolean", config: {} },
  { key: "armrests", label: "Armrests", type: "radio", config: { options: options("None", "Fixed", "Adjustable") } },
  { key: "capacity_kg", label: "Capacity", type: "number", config: { unit: "kg", min: 4, max: 15 } },
  { key: "load_type", label: "Load type", type: "radio", config: { options: options("Front load", "Top load") } },
  {
    key: "wash_program",
    label: "Type",
    type: "radio",
    config: { options: options("Fully automatic", "Semi automatic") },
  },
];
