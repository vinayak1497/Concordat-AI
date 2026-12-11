import { test, expect, Page } from "@playwright/test";
const raw = process.env.CONCORDAT_QA_ACCOUNTS;
test.skip(
  !raw,
  "Requires isolated live QA accounts provisioned by scripts.verify_live --browser.",
);
test("analyst and manager resolve a new confirmation through the deployed UI", async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(240000);
  const accounts = JSON.parse(raw!);
  async function login(role: string) {
    const ctx = await browser.newContext({ baseURL, colorScheme: "light" });
    const p = await ctx.newPage();
    await p.goto("/login");
    await p.getByRole("button", { name: "Switch to dark theme" }).click();
    await p.getByLabel("Work email").fill(accounts[role].email);
    await p
      .getByLabel("Password", { exact: true })
      .fill(accounts[role].password);
    await p.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(p.getByRole("heading", { name: role==="administrator" ? "Administrator dashboard" : "Overview" })).toBeVisible({
      timeout: 30000,
    });
    await expect(p.locator(".desk")).toHaveCSS("background-color", "rgb(17, 20, 24)");
    await p.getByRole("button", {name:"Switch to light theme"}).click();
    await expect(p.locator("html")).not.toHaveClass(/dark/);
    await p.getByRole("button", {name:"Switch to dark theme"}).click();
    return p;
  }
  const a = await login("analyst");
  await a
    .getByRole("button", { name: "Confirmation inbox", exact: true })
    .first()
    .click();
  await a
    .locator('input[type="file"]')
    .setInputFiles("../sample-data/forward-confirmation.txt");
  await expect(a.getByRole("row").filter({hasText:"forward-confirmation.txt"})).toContainText(/processed/i, {timeout:90000});
  await a
    .getByRole("button", { name: "Matching workbench", exact: true })
    .first()
    .click();
  await a
    .getByRole("row")
    .filter({ hasText: "forward-confirmation.txt" })
    .getByRole("button", { name: "Inspect" })
    .click();
  await a.getByText("Original document and extraction evidence").click();
  await expect(a.getByText("Open original file")).toBeVisible();
  await expect(a.locator(".source-text").first()).toContainText("Reference: HSBC-FX-8902");
  await a.getByText("Propose reviewed terms").click();
  await a.getByLabel("Find the internal trade").fill("CITI-FX-1001");
  await a
    .getByRole("button", { name: /CITI-FX-1001/ })
    .waitFor({ timeout: 30000 });
  await a.getByRole("button", { name: /CITI-FX-1001/ }).click();
  await expect(a.getByText("Selected internal trade", { exact: false })).toBeVisible();
  await a.getByLabel("Forward rate", { exact: true }).fill("85.20");
  await a.getByLabel("Sell amount", { exact: true }).fill("85200000");
  await a
    .getByLabel("Investigation note or decision reason")
    .fill(
      "Revised counterparty confirmation verified against the execution record.",
    );
  await a.getByRole("button", { name: "Submit for approval" }).click();
  await expect(a.getByText("Pending proposal", { exact: true })).toBeVisible({
    timeout: 30000,
  });
  const m = await login("operations_manager");
  await m
    .getByRole("button", { name: "Approvals", exact: true })
    .first()
    .click();
  await m
    .getByRole("row")
    .filter({ hasText: "forward-confirmation.txt" })
    .getByRole("button", { name: "Inspect" })
    .click();
  await m
    .getByLabel("Investigation note or decision reason")
    .fill("Independently verified the revised economics.");
  await m.getByRole("button", { name: "Approve and rematch" }).click();
  await expect(
    m.getByRole("button", { name: "Generate confirmation PDF" }),
  ).toBeVisible({ timeout: 30000 });
  const admin = await login("administrator");
  await admin
    .getByRole("button", { name: "Users", exact: true })
    .first()
    .click();
  await expect(
    admin.getByRole("cell", { name: "Synthetic analyst", exact: true }),
  ).toBeVisible();
  await a.context().close();
  await m.context().close();
  await admin.context().close();
});
