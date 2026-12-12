// Check only on submission. SHA-1 is used for the Pwned Passwords range protocol.
export async function screenNewPassword(password: string) {
  const bytes = new TextEncoder().encode(password);
  if (Array.from(password).length < 15 || bytes.length > 72) {
    throw Error("Use at least 15 characters and at most 72 UTF-8 bytes.");
  }
  let breached: boolean;
  try {
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-1", bytes));
    const hex = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const result = await fetch("https://api.pwnedpasswords.com/range/" + hex.slice(0, 5), {
      headers: { "Add-Padding": "true" },
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!result.ok) throw Error();
    const rows = (await result.text()).trim().split(/\r?\n/);
    if (!rows.every(row => /^[0-9a-f]{35}:\d+$/i.test(row))) throw Error();
    breached = rows.some(row => row.slice(0, 35).toUpperCase() === hex.slice(5) && Number(row.slice(36)) > 0);
  } catch {
    throw Error("Password screening is temporarily unavailable. Please try again.");
  }
  if (breached) throw Error("This password appears in breach data. Choose a different passphrase.");
}
