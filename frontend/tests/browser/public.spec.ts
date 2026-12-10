import { expect, test } from "@playwright/test";
test("desktop comparison and navigation", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Every trade\.\s*Verified\./ }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Compare corrected confirmation" })
    .click();
  await expect(page.getByText("All fields match")).toBeVisible();
  await page
    .getByRole("button", { name: "View original confirmation" })
    .click();
  await expect(page.getByText("INR 250,000")).toBeVisible();
  await page.getByRole("link", { name: "Explore platform" }).click();
  await expect(page).toHaveURL(/#workflow/);
});
test("mobile registration and protected redirect", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("link", { name: "Get started" }).first().click();
  await expect(page.getByLabel("Requested role")).toBeVisible();
  await page.goto("/workspace");
  await expect(page).toHaveURL(/login/);
  await expect(page.getByLabel("Work email")).toBeVisible();
});
