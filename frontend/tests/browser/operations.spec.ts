import { createHmac, randomBytes } from "node:crypto";
import { test, expect } from "@playwright/test";
test.use({ screenshot: "off", trace: "off", video: "off" });
const raw = process.env.CONCORDAT_QA_ACCOUNTS;
test.skip(!raw, "Requires the isolated workforce browser harness.");
test("analyst and manager resolve a new confirmation through the local workforce UI", async ({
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
    await p.getByLabel("Employee ID").fill(accounts[role].employee);
    await p
      .getByLabel("Password", { exact: true })
      .fill(accounts[role].password);
    await p.getByRole("button", { name: "Sign in", exact: true }).click();
    const factor = p.getByLabel("Authenticator code");
    await expect(factor).toBeVisible();
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const bits = Array.from(String(accounts[role].totp), (c) =>
      alphabet.indexOf(c).toString(2).padStart(5, "0"),
    ).join("");
    const key = Buffer.from(
      (bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2)),
    );
    const tick = Buffer.alloc(8);
    tick.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
    const digest = createHmac("sha1", key).update(tick).digest(),
      offset = digest[digest.length - 1] & 15;
    await factor.fill(
      String((digest.readUInt32BE(offset) & 0x7fffffff) % 1000000).padStart(
        6,
        "0",
      ),
    );
    await p.getByRole("button", { name: "Verify and continue" }).click();
    await expect(
      p.getByRole("heading", {
        name: role === "administrator" ? "Administrator dashboard" : "Overview",
      }),
    ).toBeVisible({
      timeout: 30000,
    });
    await expect(p.locator(".desk")).toHaveCSS(
      "background-color",
      "rgb(17, 20, 24)",
    );
    await p.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(p.locator("html")).not.toHaveClass(/dark/);
    await p.getByRole("button", { name: "Switch to dark theme" }).click();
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
  await expect(
    a.getByRole("row").filter({ hasText: "forward-confirmation.txt" }),
  ).toContainText(/processed/i, { timeout: 90000 });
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
  await expect(a.locator(".source-text").first()).toContainText(
    "Reference: HSBC-FX-8902",
  );
  await a.getByText("Propose reviewed terms").click();
  await a.getByLabel("Find the internal trade").fill("CITI-FX-1001");
  await a
    .getByRole("button", { name: /CITI-FX-1001/ })
    .waitFor({ timeout: 30000 });
  await a.getByRole("button", { name: /CITI-FX-1001/ }).click();
  await expect(
    a.getByText("Selected internal trade", { exact: false }),
  ).toBeVisible();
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
    admin.getByRole("button", { name: "Pending approvals", exact: true }),
  ).toBeVisible();
  await a.context().close();
  await m.context().close();
  await admin.context().close();
});

test("an invited employee accepts email, sets a passphrase and reaches TOTP enrollment", async ({
  page,
  request,
  baseURL,
}) => {
  const mail = process.env.WORKFORCE_MAILPIT!;
  if (
    new URL(mail).hostname !== "127.0.0.1" ||
    baseURL !== "http://localhost:3187"
  )
    throw new Error("Loopback workforce fixture required");
  const search = await request.get(mail + "/api/v1/search", {
    params: { query: "to:" + process.env.WORKFORCE_JOINER },
  });
  const messageId = (await search.json()).messages[0].ID;
  const message = await request.get(mail + "/api/v1/message/" + messageId);
  const link = (await message.json()).HTML.match(
    /href="([^"]+)"/,
  )[1].replaceAll("&amp;", "&");
  const hash = new URL(link).hash;
  await page.goto("/auth/callback" + hash);
  await page.getByRole("button", { name: "Continue securely" }).click();
  const passphrase = randomBytes(32).toString("base64url");
  await page.getByLabel("New password", { exact: true }).fill(passphrase);
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill(passphrase);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Employee ID").fill("NB009");
  await page.getByLabel("Password", { exact: true }).fill(passphrase);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("img", { name: "Authenticator enrollment QR code" }),
  ).toBeVisible({ timeout: 15000 });
  await expect(page.getByLabel("Authenticator code")).toBeVisible();
});
