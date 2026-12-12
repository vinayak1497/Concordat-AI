import { afterEach, expect, test, vi } from "vitest";
import { createHash } from "node:crypto";
import { screenNewPassword } from "../../lib/passwords";

afterEach(() => { vi.unstubAllGlobals(); });
const value = "synthetic test passphrase";
const hash = createHash("sha1").update(value).digest("hex").toUpperCase();

test("only a five-digit prefix leaves the browser and padded entries are ignored", async () => {
  const lookup = vi.fn().mockResolvedValueOnce(new Response(hash.slice(5) + ":0"))
    .mockResolvedValueOnce(new Response(hash.slice(5) + ":10"));
  vi.stubGlobal("fetch", lookup);
  await screenNewPassword(value);
  expect(lookup).toHaveBeenCalledWith("https://api.pwnedpasswords.com/range/" + hash.slice(0, 5),
    expect.objectContaining({ headers: { "Add-Padding": "true" }, credentials: "omit" }));
  await expect(screenNewPassword(value)).rejects.toThrow("breach");
});

test("rejects invalid lengths locally and blocks on invalid or unavailable results", async () => {
  const lookup = vi.fn().mockResolvedValueOnce(new Response("invalid"))
    .mockResolvedValueOnce(new Response("", { status: 503 }));
  vi.stubGlobal("fetch", lookup);
  for (const input of ["short", "界".repeat(25)]) {
    await expect(screenNewPassword(input)).rejects.toThrow("UTF-8");
  }
  expect(lookup).not.toHaveBeenCalled();
  for (let i = 0; i < 2; i++) await expect(screenNewPassword(value)).rejects.toThrow("unavailable");
});
