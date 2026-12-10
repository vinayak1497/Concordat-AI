import { expect, test, vi } from "vitest";
import { api,workspacePath } from "../../lib/api";
test("only an approved administrator lands on the administrator dashboard",()=>{
  expect(workspacePath({status:"APPROVED",role:"administrator"})).toBe("/admin");
  for(const role of ["analyst","operations_manager",null]) expect(workspacePath({status:"APPROVED",role})).toBe("/workspace");
  for(const status of ["PENDING","REJECTED","SUSPENDED"]) expect(workspacePath({status,role:"administrator"})).toBe("/workspace");
});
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
