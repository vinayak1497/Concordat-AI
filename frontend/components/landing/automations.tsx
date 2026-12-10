"use client";

import {
  ArrowUpRight,
  Clock3,
  GitCompareArrows,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  Waypoints,
  Zap,
} from "lucide-react";
import { CtaLink, Eyebrow, Reveal } from "./primitives";
import { Avatar } from "./chrome";

const rules = [
  { icon: Zap, label: "Trigger", value: "Trade discrepancy detected" },
  { icon: Waypoints, label: "Priority", value: "High" },
  { icon: UserRoundCheck, label: "Assign to", value: "Trade Operations Analyst" },
  { icon: ShieldCheck, label: "Approval", value: "Operations Manager" },
  { icon: GitCompareArrows, label: "Action", value: "Investigate and request clarification" },
  { icon: Clock3, label: "Escalation", value: "Before settlement deadline" },
];

export default function Automations() {
  return (
    <section id="automations" className="lp-section" aria-labelledby="automations-title">
      <div className="lp-container">
        <Reveal y={28}>
          <div className="lp-dark-panel relative overflow-hidden px-6 py-12 sm:px-10 lg:px-16 lg:py-16">
            <div className="lp-automation-glow" aria-hidden="true" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.05]"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)",
                backgroundSize: "52px 52px",
                maskImage: "radial-gradient(80% 80% at 20% 20%, #000, transparent 75%)",
              }}
              aria-hidden="true"
            />
            <div className="relative grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-16">
              <div>
                <Eyebrow number="04" label="Automations" inverse />
                <h2 id="automations-title" className="lp-h2 mt-5 max-w-[470px] text-white">
                  Less chasing.
                  <br />
                  More resolving.
                </h2>
                <p className="mt-5 max-w-[410px] text-[16px] leading-[1.6] tracking-[-0.01em] text-white/55">
                  Rules route the exception, set the priority and open the right review. People make the financial decision.
                </p>
                <div className="mt-7">
                  <CtaLink href="#tour" variant="inverse" size="default">
                    Explore Workflows
                  </CtaLink>
                </div>

                <div className="mt-10 grid gap-5 border-t border-white/10 pt-6 sm:grid-cols-2">
                  <div>
                    <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/10 text-[#8fb6ff]">
                      <Waypoints className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-[14px] font-medium tracking-[-0.015em] text-white">Risk-aware routing</p>
                    <p className="mt-1 text-[11.5px] leading-[1.5] text-white/45">
                      Impact and deadline set the order, not the loudest inbox.
                    </p>
                  </div>
                  <div>
                    <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/10 text-[#ccff00]">
                      <UserRoundCheck className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-[14px] font-medium tracking-[-0.015em] text-white">Human-controlled approvals</p>
                    <p className="mt-1 text-[11.5px] leading-[1.5] text-white/45">
                      The workflow prepares the decision. An authorized person makes it.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-[#1c1c1c]/90 p-2.5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.8)] backdrop-blur sm:p-3">
                <div className="flex items-center justify-between gap-3 px-2 py-1.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-[8px] bg-[#0066ff] text-white">
                      <Zap className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium leading-4 text-white">Confirmation break routing</p>
                      <p className="lp-mono text-[8px] text-white/35">Workflow 01 · revision 4</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#12a150]/15 px-2 py-1 text-[8px] font-medium text-[#7ee2aa] dark:text-night-green">
                    <span className="h-1 w-1 rounded-full bg-[#7ee2aa]" /> Active
                  </span>
                </div>

                <div className="mt-2 space-y-1.5">
                  {rules.map((rule, index) => (
                    <div key={rule.label} className="flex items-stretch gap-1.5">
                      <div className="flex w-6 shrink-0 flex-col items-center pt-3">
                        <span className="font-mono text-[7px] text-white/25">{String(index + 1).padStart(2, "0")}</span>
                        {index < rules.length - 1 ? <span className="mt-1 w-px flex-1 bg-white/10" /> : null}
                      </div>
                      <div className="lp-rule-row flex-1">
                        <span className="flex items-center gap-1.5">
                          <rule.icon className="h-2.5 w-2.5 text-white/35" />
                          <span className="lp-rule-label">{rule.label}</span>
                        </span>
                        <span className="lp-rule-value">{rule.value}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 flex flex-col gap-2 rounded-[14px] bg-white/[0.045] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex -space-x-1">
                      <Avatar initials="AK" color="#0066ff" size={20} />
                      <Avatar initials="MR" color="#635bff" size={20} />
                      <Avatar initials="OP" color="#12a150" size={20} />
                    </span>
                    <span className="text-[8.5px] text-white/50">Analyst → Operations Manager</span>
                  </div>
                  <span className="flex items-center gap-1 text-[8px] font-medium text-[#ccff00]">
                    <ShieldCheck className="h-2.5 w-2.5" /> Human approval required
                  </span>
                </div>
                <a href="#governance" className="mt-2 flex items-center justify-between px-2 py-1 text-[8.5px] text-white/35 transition-colors hover:text-white/70">
                  <span className="flex items-center gap-1"><Sparkles className="h-2.5 w-2.5" /> Every action writes an audit event</span>
                  <ArrowUpRight className="h-2.5 w-2.5" />
                </a>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
