import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openCategory, signIn } from "./helpers";
import { adminAccount } from "./test-env";

async function expectNoSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(serious.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target).join(", ")}`)).toEqual([]);
}

test("the homepage has no serious accessibility violations", async ({ page }) => {
  await page.goto("/");
  await expectNoSeriousViolations(page);
});

test("a product page has no serious accessibility violations", async ({ page }) => {
  // OnePlus 13s, 256 GB from the seed.
  await page.goto("/l/630951");
  await expectNoSeriousViolations(page);
});

test("a sell step showing errors has no serious accessibility violations", async ({ page }) => {
  await page.goto("/sell/mobile-phones");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByText("There is a problem")).toBeVisible();
  await expectNoSeriousViolations(page);
});

test("sign in has no serious accessibility violations", async ({ page }) => {
  await page.goto("/sign-in");
  await expectNoSeriousViolations(page);
});

test("the admin category editor has no serious accessibility violations", async ({ page }) => {
  await signIn(page, adminAccount.email, adminAccount.password);
  await openCategory(page, "mobile-phones");
  await expectNoSeriousViolations(page);
});
