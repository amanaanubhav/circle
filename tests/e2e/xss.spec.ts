import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sellers } from "../../seed/data/sellers";
import { openCategory, publishCategory, publishedSchema, relabelField, signIn } from "./helpers";
import { adminAccount, sellerPassword } from "./test-env";

const payloads = [
  "<script>window.__xss=1;alert(1)</script>",
  '" autofocus onfocus="window.__xss=1;alert(1)',
  "javascript:window.__xss=1;alert(1)",
  '<img src=x onerror="window.__xss=1;alert(1)">',
];
const labelPayload = '<img src=x onerror="window.__xss=1;alert(1)">';

async function expectInert(page: Page) {
  expect(await page.evaluate(() => "__xss" in window)).toBe(false);
  await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
}

test("payloads in listings and field labels render as text and never run", async ({ page, browser }) => {
  const dialogs: string[] = [];
  const seller = await browser.newPage();
  for (const watched of [page, seller]) {
    watched.on("dialog", (dialog) => {
      dialogs.push(dialog.message());
      void dialog.dismiss();
    });
  }

  await signIn(page, adminAccount.email, adminAccount.password);
  await relabelField(page, "Colour", labelPayload);
  await publishCategory(page, "mobile-phones");

  await signIn(seller, sellers[2].email, sellerPassword);
  const schema = await publishedSchema(seller, "mobile-phones");
  const numbers: number[] = [];
  for (const payload of payloads) {
    const body = {
      categoryId: schema.category.id,
      versionId: schema.versionId,
      clientKey: randomBytes(16).toString("base64url"),
      common: {
        title: `Title ${payload}`,
        description: `Description ${payload}`,
        priceRupees: 1000,
        condition: "lightly-used",
        locality: "Indiranagar",
        city: "Bengaluru",
        pinCode: "560038",
      },
      attributes: { brand: "samsung", model: payload, storage: "128-gb", under_warranty: false, color: "Black" },
    };
    const created = await seller.evaluate(async (listing) => {
      const response = await fetch("/api/v1/listings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(listing),
      });
      return { status: response.status, body: (await response.json()) as { number: number } };
    }, body);
    expect(created.status).toBe(201);
    numbers.push(created.body.number);
  }

  await seller.goto("/");
  for (const payload of payloads) await expect(seller.getByText(`Title ${payload}`)).toBeVisible();
  await expectInert(seller);

  for (const [index, payload] of payloads.entries()) {
    await seller.goto(`/l/${numbers[index]}`);
    await expect(seller.getByRole("heading", { level: 1, name: `Title ${payload}` })).toBeVisible();
    await expect(seller.getByText(`Description ${payload}`)).toBeVisible();
    await expect(seller.getByRole("definition").filter({ hasText: payload }).first()).toBeVisible();
    await expect(seller.getByRole("term").filter({ hasText: labelPayload })).toBeVisible();
    await expectInert(seller);
  }

  await openCategory(page, "mobile-phones");
  await expect(page.getByText(labelPayload).first()).toBeVisible();
  await expectInert(page);

  expect(dialogs).toEqual([]);
});
