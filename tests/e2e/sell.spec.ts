import { expect, test } from "@playwright/test";
import { fillPhoneListing } from "./helpers";

test("a new seller publishes a phone that buyers can then find", async ({ page }) => {
  const stamp = Date.now();
  const title = `Samsung Galaxy S23, 256 GB, ${stamp}`;

  await page.goto("/sign-up?next=/sell");
  await page.getByLabel(/^Your name/).fill("Meera Rao");
  await page.getByLabel(/^Email address/).fill(`meera.${stamp}@example.test`);
  await page.getByLabel(/^Password/).fill("a long enough password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/sell$/);

  await page.getByRole("link", { name: "Mobile phones", exact: true }).click();

  const warranty = page.getByRole("group", { name: /^Under warranty/ });
  const expiry = page.getByLabel(/^Warranty expiry date/);
  await warranty.getByRole("radio", { name: "Yes" }).check();
  await expect(expiry).toBeVisible();
  await warranty.getByRole("radio", { name: "No" }).check();
  await expect(expiry).toBeHidden();

  await page.getByRole("button", { name: "Continue" }).click();
  const summary = page.locator('[aria-labelledby="error-summary-title"]');
  await expect(summary).toBeFocused();
  await expect(summary).toContainText("There is a problem");
  await expect(page).toHaveTitle(/^Error: /);

  await fillPhoneListing(page, title);
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page.getByText("Listing published")).toBeVisible();
  const number = /No\. (\d{6})/.exec(await page.locator("main").innerText())?.[1];
  expect(number).toBeDefined();

  await page.goto(`/l/${number}`);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  await page.goto("/");
  await expect(page.getByText(title)).toBeVisible();

  await page.goto("/account/listings");
  await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: /^Remove/ }).click();
  await page.getByRole("button", { name: "Remove listing" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Your listings" })).toBeFocused();
  await expect(page.getByRole("status")).toHaveText(`${title} was removed.`);
  await expect(page.getByText("You have not listed anything yet.")).toBeVisible();
});
