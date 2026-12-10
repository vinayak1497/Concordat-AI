import { expect, test } from "@playwright/test";

test("appearance follows the system until a choice is saved, then syncs across tabs", async ({page, context}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  const root = page.locator("html");
  await expect(root).toHaveClass(/dark/);
  await expect(page.locator(".lp")).toHaveCSS("background-color", "rgb(17, 20, 24)");
  await page.emulateMedia({ colorScheme: "light" });
  const toggle = page.getByRole("button", {name: "Switch to dark theme"});
  await expect(toggle).toBeVisible();
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect(root).toHaveClass(/dark/);
  await page.reload();
  await expect(page.getByRole("button", {name:"Switch to light theme"})).toBeVisible();
  const other = await context.newPage();
  await other.goto("/login");
  await expect(other.locator("section")).toHaveCSS("background-color", "rgb(27, 32, 38)");
  await other.getByRole("button",{name:"Switch to light theme"}).click();
  await expect(root).not.toHaveClass(/dark/);
  await page.goto("/insights/confirmation-and-matching");
  await expect(page.getByRole("button",{name:"Switch to dark theme"})).toBeVisible();
});

test("mobile navbar switches appearance when browser storage is unavailable",async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:"light",reducedMotion:"reduce"});
  await page.addInitScript(()=>Object.defineProperty(window,"localStorage",{get(){throw new DOMException("Unavailable","SecurityError");}}));
  await page.goto("/");
  await page.getByRole("button",{name:"Switch to dark theme"}).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button",{name:"Open menu"}).click();
  await expect(page.locator("#mobile-navigation")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});
