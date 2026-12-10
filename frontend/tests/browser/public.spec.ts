import { expect, test } from "@playwright/test";
test("desktop landing leads to workspace login", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Every Trade\.\s*in Concordat/i }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Log in",exact:true }).first().click();
  await expect(page).toHaveURL(/\/login$/);
});
test("mobile registration and protected redirect", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Start for free" }).first().click();
  await expect(page.getByLabel("Requested role")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/login/);
  await expect(page.getByLabel("Work email")).toBeVisible();
});
