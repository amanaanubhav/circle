import { expect, test } from "@playwright/test";
import { listings } from "../../seed/data/listings";
import { openCategory, publishCategory, publishedSchema, relabelField, signIn } from "./helpers";
import { adminAccount } from "./test-env";

test.beforeEach(async ({ page }) => {
  await signIn(page, adminAccount.email, adminAccount.password);
});

test("the seeded laptops draft shows safe changes and changes for new listings only", async ({ page }) => {
  const withoutBattery = listings.filter(
    (listing) => listing.category === "laptops" && !("battery_health" in listing.attributes),
  ).length;

  await openCategory(page, "laptops");
  await page.getByRole("link", { name: "Review and publish" }).click();

  await expect(page.getByRole("heading", { name: "Safe" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Applies to new listings only" })).toBeVisible();
  await expect(page.getByText(`${withoutBattery} live listings have no value`)).toBeVisible();
});

test("retiring a field that another field's rule depends on is refused with a message", async ({ page }) => {
  await page.goto("/admin/fields");
  await page.getByRole("link", { name: "Under warranty", exact: true }).click();
  await page.getByRole("button", { name: "Retire field" }).click();
  await expect(page.getByText("Retire Under warranty? New forms will no longer ask for it.")).toBeFocused();
  await page.getByRole("button", { name: "Retire field" }).click();
  await expect(page.getByText(/depends on Under warranty\. Edit the rule first\./)).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/fields\/\d+$/);
});

test("version history shows how many listings each version holds", async ({ page }) => {
  await openCategory(page, "mobile-phones");
  await page.goto(`${page.url()}/history`);

  const version = (n: number) =>
    page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: new RegExp(`^Version ${n}\\b`) }) });
  await expect(version(1)).toContainText("6 live listings use this version.");
  await expect(version(2)).toContainText("3 live listings use this version.");
});

test("a relabel publishes a new version, older listings keep their labels, and restore brings it back", async ({ page }) => {
  // LG 7 kg front load, listed under washing machines version 1.
  const olderListing = 806274;

  await relabelField(page, "Load type", "Loading type");
  await publishCategory(page, "washing-machines");

  await page.goto(`/l/${olderListing}`);
  const details = page.getByRole("region", { name: "All details" });
  await expect(details.getByRole("term").filter({ hasText: /^Load type$/ })).toBeVisible();
  await expect(details.getByRole("definition").filter({ hasText: /^Front load$/ })).toBeVisible();
  await expect(page.getByText("Loading type")).toHaveCount(0);

  await openCategory(page, "washing-machines");
  await page.goto(`${page.url()}/history`);
  await page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: /^Version 1\b/ }) })
    .getByRole("button", { name: "Restore this version" })
    .click();

  await expect.poll(async () => (await publishedSchema(page, "washing-machines")).version).toBe(3);
  const restored = await publishedSchema(page, "washing-machines");
  expect(restored.fields.find((field) => field.key === "load_type")?.label).toBe("Load type");
});
