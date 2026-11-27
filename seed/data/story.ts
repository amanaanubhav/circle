import type { SeedAssignment } from "./categories";

export type StoryStep =
  // Sets the category draft to its assignments in categories.ts, without omit and with change applied.
  | {
      action: "draft";
      category: string;
      omit?: string[];
      change?: Record<string, Partial<Omit<SeedAssignment, "field">>>;
    }
  | { action: "relabel"; field: string; label: string }
  | { action: "publish"; category: string; note: string }
  | { action: "list"; listings: number[] };

export const story: StoryStep[] = [
  {
    action: "draft",
    category: "mobile-phones",
    omit: ["repairs_done", "repair_details"],
    change: { storage: { allowedOptions: ["16-gb", "32-gb", "64-gb", "128-gb", "256-gb", "512-gb", "1-tb"] } },
  },
  { action: "publish", category: "mobile-phones", note: "First version" },
  { action: "list", listings: [418203, 527614, 630951, 742186, 853420, 961375] },
  { action: "draft", category: "mobile-phones" },
  { action: "publish", category: "mobile-phones", note: "Ask about repairs, stop offering 16 GB" },
  { action: "draft", category: "sofas", change: { dimensions: { requirement: "optional" } } },
  { action: "publish", category: "sofas", note: "First version" },
  { action: "list", listings: [304718, 315902, 327465, 339810] },
  { action: "draft", category: "sofas" },
  { action: "publish", category: "sofas", note: "Dimensions are now required" },
  { action: "draft", category: "laptops" },
  { action: "publish", category: "laptops", note: "First version" },
  { action: "list", listings: [452307, 463891, 475126, 486540] },
  { action: "draft", category: "headphones" },
  { action: "publish", category: "headphones", note: "First version" },
  { action: "list", listings: [517283, 528694] },
  { action: "draft", category: "beds" },
  { action: "publish", category: "beds", note: "First version" },
  { action: "list", listings: [604152, 615937] },
  { action: "draft", category: "office-chairs" },
  { action: "publish", category: "office-chairs", note: "First version" },
  { action: "list", listings: [702468, 713805, 725139] },
  { action: "draft", category: "washing-machines" },
  { action: "publish", category: "washing-machines", note: "First version" },
  { action: "list", listings: [806274, 817593, 829046] },
  { action: "list", listings: [904631, 915287, 926718] },
  { action: "draft", category: "tablets" },
  { action: "relabel", field: "screen_size", label: "Display size" },
  {
    action: "draft",
    category: "laptops",
    omit: ["under_warranty"],
    change: { battery_health: { requirement: "required" } },
  },
];
