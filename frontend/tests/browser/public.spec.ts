import { expect, test } from "@playwright/test";
test("desktop landing leads to workspace login", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Every Trade\.\s*in Concordat/i }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Employee sign in",exact:true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
});
test("mobile employee sign-in and protected redirect", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Employee sign in" }).first().click();
  await expect(page.getByLabel("Employee ID")).toBeVisible();
  await expect(page.getByRole("combobox")).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/login/);
  await expect(page.getByLabel("Employee ID")).toBeVisible();
});

test("landing uses enterprise access language only", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Access workspace" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Contact administrator" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Book a walkthrough" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Get started|Start for free/i })).toHaveCount(0);
});

test("password recovery and invalid verification links have a way back", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("link", {name: "Forgot password?"}).click();
  await expect(page.getByLabel("Employee ID")).toBeVisible();
  await expect(page.getByRole("button", {name: "Send recovery email"})).toBeVisible();
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
  await page.goto("/auth/callback#error=access_denied&error_code=otp_expired");
  await expect(page.locator('p[role="alert"].notice')).toContainText("expired");
  await expect(page.getByRole("link", {name: "Return to login"})).toBeVisible();
});
