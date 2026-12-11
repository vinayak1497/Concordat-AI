"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";
import Brand from "./Brand";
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
}: {
  registering?: boolean;
}) {
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<Values>();
  const [error, setError] = useState(""),
    [done, setDone] = useState(false),
    [slow, setSlow] = useState(false);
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
    try {
      z.email().parse(v.email.trim());
      if (registering) {
        if (v.confirm !== v.password) throw Error("Passwords must match.");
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
        setDone(true);
      } else {
        const { error } = await auth().auth.signInWithPassword({
          email: v.email.trim(),
          password: v.password,
        });
        if (error) throw error;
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
            ? "Registration submitted"
            : registering
              ? "Request workspace access"
              : "Log in to your workspace"}
        </h1>
        <p>
          {done
            ? "Check your inbox to verify your email. Your administrator will review your access request."
            : registering
              ? "Your administrator reviews each request before granting desk access."
              : "Use your registered work email to access your desk."}
        </p>
        {done ? (
          <Link href="/login" className="button blue">
            Return to login
          </Link>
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
            <label>
              Password
              <input
                type="password"
                autoComplete={registering ? "new-password" : "current-password"}
                {...register("password")}
                required
                minLength={registering ? 12 : 1}
              />
            </label>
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
            <button className="button blue" disabled={isSubmitting || navigating}>
              {isSubmitting || navigating
                ? "Please wait…"
                : registering
                  ? "Request access"
                  : "Log in"}
            </button>
            {slow && !error && (
              <p className="notice" role="status">
                The workspace service is waking up. Your sign-in will continue
                on its own.
              </p>
            )}
            <Link href={registering ? "/login" : "/register"}>
              {registering
                ? "Already registered? Log in"
                : "Request a workspace account"}
            </Link>
          </form>
        )}
      </section>
    </main>
  );
}
