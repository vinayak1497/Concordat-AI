import { expect, test, vi } from "vitest";
import { api,iamQuery,workspacePath } from "../../lib/api";
test("only an approved administrator lands on the administrator dashboard",()=>{
  expect(workspacePath({status:"APPROVED",role:"administrator"})).toBe("/admin");
  for(const role of ["analyst","operations_manager",null]) expect(workspacePath({status:"APPROVED",role})).toBe("/workspace");
  for(const status of ["PENDING","REJECTED","SUSPENDED"]) expect(workspacePath({status,role:"administrator"})).toBe("/workspace");
});
test("employee search carries directory and access filters",()=>{
  const path=iamQuery("priya shah",100,{department:"Trade Operations",designation:"Trade Analyst",employment:"active",access:"APPROVED"});
  const q=new URLSearchParams(path.split("?")[1]);
  expect(q.get("q")).toBe("priya shah");
  expect(q.get("offset")).toBe("100");
  expect(q.get("department")).toBe("Trade Operations");
  expect(q.get("designation")).toBe("Trade Analyst");
  expect(q.get("employment")).toBe("active");
  expect(q.get("access")).toBe("APPROVED");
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
