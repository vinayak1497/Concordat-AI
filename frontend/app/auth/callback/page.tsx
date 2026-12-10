"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { auth } from "../../../lib/api";
export default function Callback() {
  const [message, set] = useState("Verifying your email…");
  useEffect(() => {
    (async () => {
      const code = new URLSearchParams(location.search).get("code");
      const s = auth();
      if (code) {
        const { error } = await s.auth.exchangeCodeForSession(code);
        if (error && !(await s.auth.getSession()).data.session) {
          set(
            "Open the verification link in the browser where you registered, or log in after verification.",
          );
          return;
        }
      }
      location.replace("/workspace");
    })().catch(() => set("Verification could not complete. Try signing in."));
  }, []);
  return (
    <main className="account">
      <p>{message}</p>
      <Link href="/login">Log in</Link>
    </main>
  );
}
