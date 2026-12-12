"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Brand from "../../../components/Brand";
import ThemeToggle from "../../../components/ui/sun-moon-theme-toggle";
import { api, auth, publicAuth } from "../../../lib/api";
import { screenNewPassword } from "../../../lib/passwords";

export default function Callback() {
  const [action, setAction] = useState<"invite" | "recovery" | null>(null),
    [token, setToken] = useState("");
  const [verified, setVerified] = useState(false),
    [factor, setFactor] = useState(""),
    [otp, setOtp] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    const fields = new URLSearchParams(location.hash.slice(1)),
      type = fields.get("type");
    if (
      (type === "invite" || type === "recovery") &&
      fields.get("token_hash")
    ) {
      setAction(type);
      setToken(fields.get("token_hash")!);
    } else
      setError(
        "This link is invalid or expired. Request a new email from your administrator.",
      );
  }, []);
  async function verify() {
    if (!action || busy) return;
    setBusy(true);
    setError("");
    try {
      const client = auth().auth;
      const result =
        action === "invite"
          ? await client.setSession(
              await publicAuth("accept-invite", { token_hash: token }),
            )
          : await client.verifyOtp({ type: action, token_hash: token });
      if (result.error) throw result.error;
      history.replaceState(null, "", location.pathname);
      setToken("");
      const factors = await client.mfa.listFactors();
      if (factors.error) throw factors.error;
      setFactor(factors.data.totp[0]?.id || "");
      setVerified(true);
    } catch {
      setError(
        "This link could not be verified. It may have expired or already been used.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const values = new FormData(event.currentTarget),
      password = String(values.get("password"));
    if (password !== values.get("confirm")) {
      setError("Passwords must match.");
      return;
    }
    if (
      Array.from(password).length < 15 ||
      new TextEncoder().encode(password).length > 72
    ) {
      setError("Use at least 15 characters and at most 72 UTF-8 bytes.");
      return;
    }
    setBusy(true);
    try {
      await screenNewPassword(password);
      const client = auth().auth;
      if (factor) {
        const challenge = await client.mfa.challengeAndVerify({
          factorId: factor,
          code: otp,
        });
        if (challenge.error) throw challenge.error;
      }
      await api("/auth/password", "POST", {password});
      await client.signOut({ scope: "local" });
      location.replace("/login");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to save your password.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="account">
      <header className="account-nav">
        <Brand />
        <ThemeToggle />
      </header>
      <section>
        <h1>
          {verified
            ? "Choose your password"
            : action === "recovery"
              ? "Reset your password"
              : "Activate your workforce account"}
        </h1>
        {verified ? (
          <form onSubmit={save}>
            <label>
              New password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={15}
                required
              />
            </label>
            <label>
              Confirm new password
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                minLength={15}
                required
              />
            </label>
            {factor && (
              <label>
                Authenticator code
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </label>
            )}
            <button className="button blue" disabled={busy}>
              Save password
            </button>
          </form>
        ) : (
          action && (
            <button className="button blue" disabled={busy} onClick={verify}>
              {busy ? "Verifying…" : "Continue securely"}
            </button>
          )
        )}
        {error && (
          <p role="alert" className="notice">
            {error}
          </p>
        )}
        <p>
          <Link href="/login">Return to login</Link>
        </p>
      </section>
    </main>
  );
}
