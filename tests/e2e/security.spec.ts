import { expect, test } from "@playwright/test";
import { sellers } from "../../seed/data/sellers";
import { fillPhoneListing, relabelField, signIn } from "./helpers";
import { adminAccount, sellerPassword } from "./test-env";

const [karthik, deepa] = sellers;

function nonceOf(csp: string | undefined): string | undefined {
  return /'nonce-([^']+)'/.exec(csp ?? "")?.[1];
}

test("HTML, API and not found responses carry the security headers", async ({ request }) => {
  const routes = [
    { path: "/", status: 200 },
    { path: "/api/v1/categories", status: 200 },
    { path: "/no-such-page", status: 404 },
    { path: "/apix", status: 404 },
  ];
  for (const { path, status } of routes) {
    const response = await request.get(path);
    const headers = response.headers();
    expect(response.status(), path).toBe(status);
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("strict-origin-when-cross-origin");
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["cross-origin-opener-policy"], path).toBe("same-origin");
    expect(headers["permissions-policy"], path).toContain("camera=()");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["x-powered-by"], path).toBeUndefined();
    if (path.startsWith("/api/")) {
      expect(headers["content-security-policy"], path).toBe("default-src 'none'; frame-ancestors 'none'");
    } else {
      expect(nonceOf(headers["content-security-policy"]), path).toBeTruthy();
    }
  }
});

test("every script carries the nonce of its own response and the nonce changes per request", async ({ request }) => {
  const first = await request.get("/");
  const nonce = nonceOf(first.headers()["content-security-policy"]);
  const scripts = (await first.text()).match(/<script\b[^>]*>/g) ?? [];
  expect(scripts.length).toBeGreaterThan(0);
  for (const script of scripts) expect(script).toContain(`nonce="${nonce}"`);

  const second = await request.get("/");
  expect(nonceOf(second.headers()["content-security-policy"])).not.toBe(nonce);
});

test("the sell flow raises no CSP violations", async ({ page }) => {
  const violations: string[] = [];
  await page.exposeFunction("reportCspViolation", (violation: string) => {
    violations.push(violation);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = (window as unknown as { reportCspViolation: (violation: string) => void }).reportCspViolation;
      report(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });

  await signIn(page, karthik.email, sellerPassword);
  await page.goto("/sell");
  await page.getByRole("link", { name: "Mobile phones", exact: true }).click();
  await fillPhoneListing(page, `Samsung Galaxy S23, 256 GB, ${Date.now()}`);
  await page.getByRole("button", { name: "Publish listing" }).click();
  await expect(page.getByText("Listing published")).toBeVisible();

  expect(violations).toEqual([]);
});

test("a seller gets a 404 from the admin area", async ({ page }) => {
  await signIn(page, deepa.email, sellerPassword);
  const response = await page.goto("/admin");
  expect(response?.status()).toBe(404);
});

test("a signed-out visit to your listings goes to sign in", async ({ page }) => {
  await page.goto("/account/listings");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Faccount%2Flistings$/);
});

test("an admin action replayed without the session cookie changes nothing", async ({ page, request }) => {
  await signIn(page, adminAccount.email, adminAccount.password);
  const captured = page.waitForRequest((sent) => sent.method() === "POST" && "next-action" in sent.headers());
  await relabelField(page, "Graphics card", "Graphics processor");
  const action = await captured;
  const body = action.postData() ?? "";
  expect(body).toContain("Graphics processor");

  // The request fixture has its own cookie jar, so this replay carries no session.
  await request.post(action.url(), {
    headers: action.headers(),
    data: body.replaceAll("Graphics processor", "Replayed label"),
  });

  await page.goto("/admin/fields");
  await expect(page.getByRole("link", { name: "Graphics processor", exact: true })).toBeVisible();
  await expect(page.getByText("Replayed label")).toHaveCount(0);
});

test("a seller replaying mark as sold on another seller's listing changes nothing", async ({ page }) => {
  // Apple iPhone 13 is Karthik's; Samsung Galaxy S23 is Deepa's.
  const own = { number: "418203", title: "Apple iPhone 13, 128 GB" };
  const others = "527614";

  await signIn(page, karthik.email, sellerPassword);
  await page.goto("/account/listings");
  const captured = page.waitForRequest((sent) => sent.method() === "POST" && "next-action" in sent.headers());
  await page
    .getByRole("listitem")
    .filter({ hasText: own.title })
    .getByRole("button", { name: "Mark as sold" })
    .click();
  const action = await captured;
  const body = action.postData() ?? "";
  expect(body).toContain(own.number);

  await page.request.post(action.url(), {
    headers: action.headers(),
    data: body.replaceAll(own.number, others),
  });

  const response = await page.goto(`/l/${others}`);
  expect(response?.status()).toBe(200);
});
