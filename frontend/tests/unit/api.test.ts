import { expect, test, vi } from "vitest";
import { api } from "../../lib/api";
vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => ({
    auth: { getSession: async () => ({ data: { session: null } }) },
  }),
}));
test("protected API requires a signed-in session", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "public-test");
  await expect(api("/trades")).rejects.toThrow("Sign in required");
  vi.unstubAllEnvs();
});
