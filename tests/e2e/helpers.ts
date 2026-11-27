import { expect, type Page } from "@playwright/test";

type PublishedSchema = {
  versionId: number;
  version: number;
  category: { id: number; name: string };
  fields: { key: string; label: string }[];
};

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel(/^Email address/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).not.toHaveURL(/\/sign-in/);
}

export async function publishedSchema(page: Page, slug: string): Promise<PublishedSchema> {
  const response = await page.request.get(`/api/v1/categories/${slug}/schema`);
  expect(response.ok()).toBe(true);
  return response.json();
}

export async function openCategory(page: Page, slug: string) {
  const { category } = await publishedSchema(page, slug);
  await page.goto("/admin");
  await page.getByRole("link", { name: category.name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: category.name })).toBeVisible();
}

export async function publishCategory(page: Page, slug: string) {
  const { version } = await publishedSchema(page, slug);
  await openCategory(page, slug);
  await page.getByRole("link", { name: "Review and publish" }).click();
  await page.getByRole("button", { name: `Publish version ${version + 1}` }).click();
  await expect.poll(async () => (await publishedSchema(page, slug)).version).toBe(version + 1);
}

export async function relabelField(page: Page, label: string, newLabel: string) {
  await page.goto("/admin/fields");
  await page.getByRole("link", { name: label, exact: true }).click();
  await page.getByRole("textbox", { name: "Label (required)" }).fill(newLabel);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("link", { name: newLabel, exact: true })).toBeVisible();
}

// Starts on step 1 of the Mobile phones form and ends on the check page.
export async function fillPhoneListing(page: Page, title: string) {
  await page.getByRole("combobox", { name: /^Brand/ }).selectOption({ label: "Samsung" });
  await page.getByLabel(/^Model/).fill("Galaxy S23");
  await page.getByLabel(/^Storage/).selectOption({ label: "256 GB" });
  await page.getByRole("group", { name: /^Under warranty/ }).getByRole("radio", { name: "No" }).check();
  await page.getByRole("group", { name: /^Overall condition/ }).getByRole("radio", { name: /^Lightly Used/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel(/^Title/).fill(title);
  await page.getByLabel(/^Description/).fill("Bought in 2023 and used with a cover. Box and bill are with me.");
  await page.getByLabel(/^Price/).fill("38500");
  await page.getByLabel(/^Locality/).fill("Koramangala");
  await page.getByLabel(/^PIN code/).fill("560034");
  await page.getByRole("button", { name: "Continue" }).click();
}
