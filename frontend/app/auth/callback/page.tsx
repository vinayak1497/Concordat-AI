"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Brand from "../../../components/Brand";
import ThemeToggle from "../../../components/ui/sun-moon-theme-toggle";
import { auth } from "../../../lib/api";
import { screenNewPassword } from "../../../lib/passwords";

type Action = "signup" | "recovery";
export default function Callback() {
  const [action, setAction] = useState<Action | null>(null);
  const [resetting, setResetting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    const url = new URL(location.href);
    const fields = new URLSearchParams(url.hash.slice(1));
    const type = fields.get("type");
    if (url.searchParams.has("error") || fields.has("error")) {
      setError("This email link has expired or was already used.");
    } else if (fields.has("token_hash") && (type === "signup" || type === "recovery")) {
      setAction(type);
    } else if (fields.has("access_token") && fields.has("refresh_token")) {
      const access = fields.get("access_token")!;
      const refresh = fields.get("refresh_token")!;
      auth().auth.setSession({access_token:access,refresh_token:refresh}).then(({error}) => {
        if (!active) return;
        if (error) {setError("This session link is invalid or has expired."); return;}
        window.history.replaceState(null,"",location.pathname);
        if (type === "recovery") setResetting(true);
        else location.replace("/workspace");
      }).catch(() => {if (active) setError("Could not verify the session link.");});
    } else if (url.searchParams.has("code")) {
      // Let this handler own the exchange for legacy PKCE emails.
      legacyExchange(url.searchParams.get("code")!).then(ok => {
        if (!active) return;
        if (ok) location.replace("/workspace");
        else setError("Open this link in the browser where you registered, or try signing in.");
      });
    } else {
      setError("Open the complete link from your confirmation or password reset email.");
    }
    return () => { active = false; };
  }, []);

  async function verify() {
    if (!action || busy) return;
    setBusy(true);
    setError("");
    try {
      const token = new URLSearchParams(location.hash.slice(1)).get("token_hash");
      if (!token) throw Error("Missing link");
      const {error} = await auth().auth.verifyOtp({token_hash: token, type: action});
      if (error) throw error;
      window.history.replaceState(null, "", location.pathname);
      if (action === "recovery") setResetting(true);
      else location.replace("/workspace");
    } catch {
      setError("Verification failed. Check your connection or request a fresh link.");
    } finally { setBusy(false); }
  }
  return <main className="account">
    <header className="account-nav"><Brand /><ThemeToggle /></header>
    <section>
      <h1>{resetting ? "Choose a new password" : action === "recovery" ? "Reset your password" : "Confirm your email"}</h1>
      {error && <p role="alert" className="notice">{error}</p>}
      {resetting ? <form onSubmit={async event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const password = String(fields.get("password"));
        if (password !== fields.get("confirm")) {setError("Passwords must match."); return;}
        setBusy(true);
        setError("");
        try {
          await screenNewPassword(password);
          const {error} = await auth().auth.updateUser({password});
          if (error) throw error;
          location.replace("/workspace");
        } catch (e) {setError(e instanceof Error ? e.message : "Could not update password.");}
        finally {setBusy(false);}
      }}>
        <label>New password<input name="password" type="password" autoComplete="new-password" minLength={15} required /></label>
        <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" minLength={15} required /></label>
        <button className="button blue" disabled={busy}>Save new password</button>
      </form> : action ? <button className="button blue" onClick={verify} disabled={busy}>
        {busy ? "Verifying…" : action === "recovery" ? "Continue to password reset" : "Verify email"}
      </button> : !error && <p role="status">Verifying email…</p>}
      {error && <p><Link href="/forgot-password">Request a password reset</Link></p>}
      <p><Link href="/login">Return to login</Link></p>
    </section>
  </main>;
}

let exchange: {code: string; result: Promise<boolean>} | undefined;
function legacyExchange(code: string) {
  if (exchange?.code !== code) {
    exchange = {code, result: auth().auth.exchangeCodeForSession(code).then(r => !r.error, () => false)};
  }
  return exchange.result;
}
