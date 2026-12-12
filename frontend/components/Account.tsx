"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Brand from "./Brand";
import ThemeToggle from "./ui/sun-moon-theme-toggle";
import { api, auth, publicAuth, warmApi } from "../lib/api";

export default function Account({
  recovering = false,
}: {
  recovering?: boolean;
}) {
  const [employee, setEmployee] = useState(""),
    [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [sent, setSent] = useState(false);
  const [factor, setFactor] = useState(""),
    [qr, setQr] = useState(""),
    [code, setCode] = useState("");
  useEffect(() => {
    void warmApi();
  }, []);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const client = auth().auth;
      if (recovering) {
        await publicAuth("recover", { employee_id: employee });
        setSent(true);
      } else if (factor) {
        const result = await client.mfa.challengeAndVerify({
          factorId: factor,
          code,
        });
        if (result.error) throw result.error;
        setCode("");
        const me = await api("/me");
        location.replace(me.role === "administrator" ? "/admin" : "/workspace");
      } else {
        const tokens = await publicAuth("login", {
          employee_id: employee,
          password,
        });
        setPassword("");
        const signed = await client.setSession(tokens);
        if (signed.error) throw signed.error;
        const onboarding = await api("/auth/session");
        const list = await client.mfa.listFactors();
        if (list.error) throw list.error;
        const verified = onboarding.factor_id
          ? list.data.totp.find((f) => f.id === onboarding.factor_id)
          : list.data.totp[0];
        if (onboarding.factor_id && !verified)
          throw Error("Contact your administrator for authenticator recovery.");
        if (verified) setFactor(verified.id);
        else {
          // Clean up interrupted enrollment attempts on this authenticated account.
          for (const pending of list.data.all.filter(
            (f) => f.factor_type === "totp" && f.status === "unverified",
          ))
            await client.mfa.unenroll({ factorId: pending.id });
          const enrollment = await client.mfa.enroll({
            factorType: "totp",
            issuer: "Nixa Bank",
          });
          if (enrollment.error) throw enrollment.error;
          setQr(enrollment.data.totp.qr_code);
          setFactor(enrollment.data.id);
        }
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Sign-in unavailable. Please try again.",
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
        <p>Nixa Bank</p>
        <h1>
          {recovering
            ? "Recover your password"
            : factor
              ? "Verify your authenticator"
              : "Employee sign in"}
        </h1>
        {sent ? (
          <p role="status">
            If your account is eligible, a recovery email will arrive in your
            corporate inbox.
          </p>
        ) : (
          <form onSubmit={submit}>
            {factor ? (
              <>
                {qr && (
                  <>
                    <p>Scan this code in your authenticator app.</p>
                    <img
                      width="200"
                      height="200"
                      src={qr}
                      alt="Authenticator enrollment QR code"
                    />
                  </>
                )}
                <label>
                  Authenticator code
                  <input
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    required
                  />
                </label>
              </>
            ) : (
              <>
                <label>
                  Employee ID
                  <input
                    autoComplete="username"
                    required
                    maxLength={40}
                    value={employee}
                    onChange={(e) => setEmployee(e.target.value)}
                  />
                </label>
                {!recovering && (
                  <label>
                    Password
                    <input
                      type="password"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </label>
                )}
              </>
            )}
            {error && (
              <p className="notice" role="alert">
                {error}
              </p>
            )}
            <button className="button blue" disabled={busy}>
              {busy
                ? "Please wait…"
                : recovering
                  ? "Send recovery email"
                  : factor
                    ? "Verify and continue"
                    : "Sign in"}
            </button>
          </form>
        )}
        <p>
          <Link href={recovering ? "/login" : "/forgot-password"}>
            {recovering ? "Return to sign in" : "Forgot password?"}
          </Link>
        </p>
        <p>
          Access to Concordat AI is restricted to authorized organizational
          employees. Contact your administrator if you require access.
        </p>
      </section>
    </main>
  );
}
