"use client";

import * as React from "react";
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronDown,
  ClipboardCheck,
  Copy,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { Eyebrow, Reveal } from "./primitives";

type Fields = {
  name: string;
  email: string;
  organization: string;
  role: string;
  message: string;
};

const empty: Fields = { name: "", email: "", organization: "", role: "", message: "" };

function validate(values: Fields) {
  const errors: Partial<Record<keyof Fields, string>> = {};
  if (values.name.trim().length < 2) errors.name = "Please enter your name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u.test(values.email.trim())) errors.email = "Enter a valid work email.";
  if (values.organization.trim().length < 2) errors.organization = "Please enter your organization.";
  if (!values.role) errors.role = "Select your role.";
  if (values.message.trim().length < 10) errors.message = "Tell us a little about what you are working on.";
  return errors;
}

export default function Contact() {
  const [values, setValues] = React.useState<Fields>(empty);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Fields, string>>>({});
  const [prepared, setPrepared] = React.useState<Fields | null>(null);
  const [copied, setCopied] = React.useState(false);

  const update = (key: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setValues((current) => ({ ...current, [key]: event.target.value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setCopied(false);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0) {
      const first = Object.keys(next)[0];
      document.getElementById(`contact-${first}`)?.focus();
      return;
    }
    setPrepared(values);
    setCopied(false);
  };

  const copy = async () => {
    if (!prepared) return;
    const text = `Name: ${prepared.name}\nWork email: ${prepared.email}\nOrganization: ${prepared.organization}\nRole: ${prepared.role}\n\n${prepared.message}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="contact" className="lp-section" aria-labelledby="contact-title">
      <div className="lp-container">
        <Reveal y={28}>
          <div className="relative overflow-hidden rounded-[32px] bg-[#141414] p-5 sm:rounded-[40px] sm:p-8 lg:p-12">
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.05]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
                backgroundSize: "48px 48px",
                maskImage: "radial-gradient(70% 90% at 15% 10%, #000, transparent 75%)",
              }}
              aria-hidden="true"
            />
            <div className="relative grid gap-10 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] lg:gap-14">
              <div className="text-white">
                <Eyebrow number="11" label="Contact" inverse />
                <h2 id="contact-title" className="lp-h2 mt-5 max-w-[390px] text-white">
                  Let&apos;s talk post-trade.
                </h2>
                <p className="mt-4 max-w-[380px] text-[15.5px] leading-[1.6] tracking-[-0.01em] text-white/55">
                  Tell us how confirmations, matching and exceptions reach your desk today. We&apos;ll use it to prepare a relevant walkthrough.
                </p>

                <div className="mt-7 space-y-3">
                  {[
                    ["Bring your current flow", "Documents, instruments and hand-offs you handle."],
                    ["See the controls", "Evidence, maker-checker and the AI boundary."],
                    ["Leave with a clear view", "What Concordat would change, and what it would not."],
                  ].map(([title, body]) => (
                    <div key={title} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#ccff00] text-[#141414]">
                        <Check className="h-2 w-2" strokeWidth={4} />
                      </span>
                      <div>
                        <p className="text-[11.5px] font-medium text-white/90">{title}</p>
                        <p className="mt-0.5 text-[10px] leading-4 text-white/40">{body}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-3 border-t border-white/10 pt-5">
                  <span className="flex items-center gap-1.5 text-[9px] text-white/35"><ShieldCheck className="h-3 w-3 text-[#7ee2aa] dark:text-night-green" /> Human-controlled approvals</span>
                  <span className="flex items-center gap-1.5 text-[9px] text-white/35"><GitCompareArrows className="h-3 w-3 text-[#8fb6ff]" /> Deterministic matching</span>
                  <span className="flex items-center gap-1.5 text-[9px] text-white/35"><Sparkles className="h-3 w-3 text-[#ccff00]" /> Evidence-grounded AI</span>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white dark:bg-night-card p-4 shadow-[0_40px_80px_-40px_rgba(0,0,0,0.7)] sm:p-6">
                {prepared ? (
                  <div className="flex min-h-[460px] flex-col justify-center">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-[#e7f6ee] dark:bg-night-green-soft text-[#12a150] dark:text-night-green">
                      <CheckCheck className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-[24px] font-medium tracking-[-0.04em] text-[#141414] dark:text-night-ink">Your message is ready.</h3>
                    <p className="mt-2 max-w-[390px] text-[12.5px] leading-[1.6] text-[#7a7a7a] dark:text-night-body">
                      This build validates the form locally but is not connected to a contact inbox, so nothing has been sent. Copy the message and send it through your usual channel.
                    </p>
                    <div className="mt-5 rounded-[14px] border border-[#ededed] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card p-3.5">
                      <p className="text-[9px] font-medium uppercase tracking-[0.08em] text-[#9a9a9a] dark:text-night-muted">Prepared message</p>
                      <p className="mt-1 text-[11px] font-medium text-[#3f3f3f] dark:text-night-ink">{prepared.name} · {prepared.organization}</p>
                      <p className="text-[10px] text-[#8a8a8a] dark:text-night-muted">{prepared.email} · {prepared.role}</p>
                      <p className="mt-2 max-h-[86px] overflow-y-auto text-[10.5px] leading-[1.5] text-[#6e6e6e] dark:text-night-body">{prepared.message}</p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={copy}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#141414] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[#2b2b2b]"
                      >
                        {copied ? <CheckCheck className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? "Copied" : "Copy message"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPrepared(null);
                          setValues(empty);
                          setCopied(false);
                        }}
                        className="inline-flex h-10 items-center justify-center rounded-full border border-black/10 dark:border-white/10 bg-white dark:bg-night-card px-4 text-[12px] font-medium text-[#4a4a4a] dark:text-night-body transition-colors hover:bg-[#f7f7f7] dark:hover:bg-night-raised"
                      >
                        Prepare another
                      </button>
                    </div>
                    <p className="mt-3 flex items-center gap-1.5 text-[9px] text-[#a4a4a4] dark:text-night-muted">
                      <ClipboardCheck className="h-3 w-3 text-[#0066ff] dark:text-night-blue" /> No newsletter, tracking or third-party marketing.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={submit} noValidate>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[12px] font-medium text-[#141414] dark:text-night-ink">Tell us about your desk</p>
                        <p className="mt-0.5 text-[9.5px] text-[#a4a4a4] dark:text-night-muted">All fields are used only for this enquiry.</p>
                      </div>
                      <span className="rounded-full bg-[#f4f4f4] dark:bg-night-raised px-2 py-1 font-mono text-[8px] text-[#8a8a8a] dark:text-night-muted">Post-trade</span>
                    </div>

                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label htmlFor="contact-name" className="lp-label">Name</label>
                        <input
                          id="contact-name"
                          name="name"
                          autoComplete="name"
                          value={values.name}
                          onChange={update("name")}
                          className="lp-field"
                          placeholder="Your full name"
                          aria-invalid={Boolean(errors.name)}
                        />
                        {errors.name ? <p className="lp-error">{errors.name}</p> : null}
                      </div>
                      <div>
                        <label htmlFor="contact-email" className="lp-label">Work email</label>
                        <input
                          id="contact-email"
                          name="email"
                          type="email"
                          autoComplete="email"
                          value={values.email}
                          onChange={update("email")}
                          className="lp-field"
                          placeholder="you@company.com"
                          aria-invalid={Boolean(errors.email)}
                        />
                        {errors.email ? <p className="lp-error">{errors.email}</p> : null}
                      </div>
                      <div>
                        <label htmlFor="contact-organization" className="lp-label">Organization</label>
                        <input
                          id="contact-organization"
                          name="organization"
                          autoComplete="organization"
                          value={values.organization}
                          onChange={update("organization")}
                          className="lp-field"
                          placeholder="Firm or desk"
                          aria-invalid={Boolean(errors.organization)}
                        />
                        {errors.organization ? <p className="lp-error">{errors.organization}</p> : null}
                      </div>
                      <div>
                        <label htmlFor="contact-role" className="lp-label">Role</label>
                        <div className="relative">
                          <select
                            id="contact-role"
                            name="role"
                            value={values.role}
                            onChange={update("role")}
                            className={cn("lp-field appearance-none pr-9", !values.role && "text-[#a4a4a4] dark:text-night-muted")}
                            aria-invalid={Boolean(errors.role)}
                          >
                            <option value="">Select your role</option>
                            <option>Trade operations analyst</option>
                            <option>Operations manager</option>
                            <option>Administrator</option>
                            <option>Other</option>
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9a9a9a] dark:text-night-muted" />
                        </div>
                        {errors.role ? <p className="lp-error">{errors.role}</p> : null}
                      </div>
                    </div>

                    <div className="mt-3">
                      <label htmlFor="contact-message" className="lp-label">Message</label>
                      <textarea
                        id="contact-message"
                        name="message"
                        value={values.message}
                        onChange={update("message")}
                        className="lp-field lp-field-area"
                        placeholder="What does your confirmation and exception process look like today?"
                        aria-invalid={Boolean(errors.message)}
                      />
                      {errors.message ? <p className="lp-error">{errors.message}</p> : null}
                    </div>

                    <button
                      type="submit"
                      className="group mt-4 flex h-11 w-full items-center justify-between rounded-full bg-[#141414] pl-5 pr-1.5 text-[13px] font-medium text-white transition-colors hover:bg-[#2b2b2b]"
                    >
                      Prepare message
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white dark:bg-night-card text-[#141414] dark:text-night-ink transition-transform duration-300 group-hover:rotate-45">
                        <ArrowUpRight className="h-4 w-4" />
                      </span>
                    </button>
                    <p className="mt-3 text-center text-[9px] leading-4 text-[#a4a4a4] dark:text-night-muted">
                      Local validation only. Contact delivery is not connected in this build; nothing is stored or sent.
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
