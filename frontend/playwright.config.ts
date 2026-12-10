import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 120000,
  use: {
    baseURL: process.env.TEST_SITE || "http://localhost:3000",
    channel: process.env.TEST_BROWSER || "msedge",
    screenshot: "only-on-failure",
  },
  workers: 1,
});
