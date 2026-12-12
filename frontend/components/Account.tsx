"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import Brand from "./Brand";
import { screenNewPassword } from "../lib/passwords";
import ThemeToggle from "./ui/sun-moon-theme-toggle";
import { auth, roles, warmApi } from "../lib/api";
type Values = {
  email: string;
  password: string;
  confirm: string;
  full_name: string;
  employee_id: string;
  department: string;
  requested_role: string;
};
export default function Account({
  registering = false,
  recovering = false,
}: {
  registering?: boolean;
  recovering?: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Values>();
  const [error, setError] = useState(""),
    [done, setDone] = useState(false),
    [slow, setSlow] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);
  const [signupEmail, setSignupEmail] = useState("");
  async function resend() {
    setSending(true);
    setError("");
    try {
      const {error} = await auth().auth.resend({type:"signup",email:signupEmail,options:{emailRedirectTo:location.origin+"/auth/callback"}});
      if (error) throw error;
      setCooldown(60);
    } catch (e) {setError(e instanceof Error ? e.message : "Could not resend verification email.");}
    finally {setSending(false);}
  }
  const router = useRouter();
  const [navigating, setNavigating] = useState(false);
  useEffect(() => {
    void warmApi();
    if (!registering) router.prefetch("/workspace");
  }, [registering, router]);
  useEffect(() => {
    if (!isSubmitting) {
      setSlow(false);
      return;
    }
    const timer = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(timer);
  }, [isSubmitting]);
  async function submit(v: Values) {
    setError("");
    setCanResend(false);
    setCooldown(0);
    try {
      if (!z.email().safeParse(v.email.trim()).success) throw Error("Enter a valid email address.");
      if (recovering) {
        const {error} = await auth().auth.resetPasswordForEmail(v.email.trim(), {redirectTo:location.origin+"/auth/callback"});
        if (error) throw error;
        setDone(true);
        return;
      }
      if (registering) {
        if (v.confirm !== v.password) throw Error("Passwords must match.");
        await screenNewPassword(v.password);
        const { error } = await auth().auth.signUp({
          email: v.email.trim(),
          password: v.password,
          options: {
            emailRedirectTo: location.origin + "/auth/callback",
            data: {
              application: "concordat",
              full_name: v.full_name,
              employee_id: v.employee_id,
              department: v.department,
              requested_role: v.requested_role,
            },
          },
        });
        if (error) throw error;
        setSignupEmail(v.email.trim());
        setCooldown(60);
        setDone(true);
      } else {
        const { error } = await auth().auth.signInWithPassword({
          email: v.email.trim(),
          password: v.password,
        });
        if (error) {
          if (error.code === "email_not_confirmed") {
            setSignupEmail(v.email.trim());
            setCanResend(true);
          }
          throw error;
        }
        // The workspace loads its own profile and routes administrators from
        // there, so the sign-in button never waits on a sleeping API.
        setNavigating(true);
        router.replace("/workspace");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in.");
    }
  }
  return (
    <main className="account">
      <header className="account-nav"><Brand /><ThemeToggle /></header>
      <section>
        <h1>
          {done
            ? (recovering ? "Check your email" : "Registration submitted")
            : recovering ? "Reset your password"
            : registering
              ? "Request workspace access"
              : "Log in to your workspace"}
        </h1>
        <p>
          {done
            ? (recovering ? "If this email is registered, a password reset link will arrive in your inbox." : "Check your inbox to verify your email. Your administrator will review your access request.")
            : recovering ? "Enter the work email associated with your account."
            : registering
              ? "Your administrator reviews each request before granting desk access."
              : "Use your registered work email to access your desk."}
        </p>
        {done ? (
          <>
          {!recovering && <button className="button outline" disabled={sending || cooldown > 0} onClick={resend}>{cooldown ? `Resend available in ${cooldown}s` : "Resend verification email"}</button>}
          {error && <p role="alert">{error}</p>}
          <Link href="/login" className="button blue">
            Return to login
          </Link></>
        ) : (
          <form onSubmit={handleSubmit(submit)}>
            {registering && (
              <>
                <label>
                  Full name
                  <input
                    autoComplete="name"
                    {...register("full_name", { required: true })}
                    required
                    maxLength={120}
                  />
                </label>
                <div className="formpair">
                  <label>
                    Employee ID
                    <input
                      {...register("employee_id")}
                      required
                      maxLength={80}
                    />
                  </label>
                  <label>
                    Department
                    <input
                      {...register("department")}
                      required
                      maxLength={120}
                    />
                  </label>
                </div>
                <label>
                  Requested role
                  <select {...register("requested_role")}>
                    {Object.entries(roles).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
            <label>
              Work email
              <input
                type="email"
                autoComplete="email"
                {...register("email")}
                required
              />
            </label>
            {!recovering && <label>
              Password
              <input
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                {...register("password")}
                required
                minLength={registering ? 15 : 1}
              />
            </label>}
            {registering && (
              <label>
                Confirm password
                <input
                  type="password"
                  autoComplete="new-password"
                  {...register("confirm")}
                  required
                />
              </label>
            )}
            {error && (
              <p role="alert" className="notice">
                {error}
              </p>
            )}
            {canResend && <button type="button" className="button outline" disabled={sending || cooldown > 0} onClick={resend}>{cooldown ? `Resend available in ${cooldown}s` : "Resend verification email"}</button>}
            <button className="button blue" disabled={isSubmitting || navigating}>
              {isSubmitting || navigating
                ? "Please wait…"
                : recovering ? "Send reset link" : registering
                  ? "Request access"
                  : "Log in"}
            </button>
            {slow && !error && (
              <p className="notice" role="status">
                Contacting the authentication service…
              </p>
            )}
            {!registering && !recovering && <Link href="/forgot-password">Forgot password?</Link>}
            <Link href={registering || recovering ? "/login" : "/register"}>
              {registering || recovering
                ? "Already registered? Log in"
                : "Request a workspace account"}
            </Link>
          </form>
        )}
      </section>
    </main>
  );
}
