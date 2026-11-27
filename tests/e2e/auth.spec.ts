import { expect, test, type Page } from "@playwright/test";
import { sellers } from "../../seed/data/sellers";
import { signIn } from "./helpers";
import { sellerPassword } from "./test-env";

const [, , arjun, fathima] = sellers;
const incorrect = "Email or password is incorrect";

async function tryPassword(page: Page, email: string, password: string) {
  await page.getByLabel(/^Email address/).fill(email);
  await page.getByLabel(/^Password/).fill(password);
  const answered = page.waitForResponse((response) => response.request().method() === "POST");
  await page.getByRole("button", { name: "Sign in" }).click();
  await answered;
}

test("a wrong password shows a message that does not say which part was wrong", async ({ page }) => {
  await page.goto("/sign-in");
  await tryPassword(page, arjun.email, "not-the-right-password");
  await expect(page.getByText(incorrect).first()).toBeVisible();
  await expect(page).toHaveURL(/\/sign-in/);
});

test("after five failures the account locks without saying so", async ({ page }) => {
  await page.goto("/sign-in");
  for (let attempt = 1; attempt <= 5; attempt++) {
    await tryPassword(page, fathima.email, `wrong-password-${attempt}`);
  }
  await tryPassword(page, fathima.email, sellerPassword);

  await expect(page.getByText(incorrect).first()).toBeVisible();
  await expect(page.getByText(/too many|try again|locked/i)).toHaveCount(0);
  await expect(page).toHaveURL(/\/sign-in/);
});

test("signing out ends the session on the server", async ({ page, context }) => {
  await signIn(page, arjun.email, sellerPassword);
  const [session] = (await context.cookies()).filter((cookie) => cookie.name === "__Host-session");
  expect(session).toBeDefined();

  await page.goto("/account/listings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");

  // Putting the old cookie back must not bring the session back.
  await context.addCookies([session]);
  await page.goto("/account/listings");
  await expect(page).toHaveURL(/\/sign-in/);
});
