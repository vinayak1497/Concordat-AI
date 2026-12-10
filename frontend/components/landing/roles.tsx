"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ClipboardCheck,
  Clock3,
  Database,
  Fingerprint,
  GitCompareArrows,
  KeyRound,
  ShieldCheck,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import { CtaLink, Reveal } from "./primitives";
import { Avatar, DataRow, MicroLabel, Status } from "./chrome";

function RoleShell({
  role,
  title,
  description,
  icon: Icon,
  color,
  dark = false,
  children,
}: {
  role: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  dark?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`lp-role-card ${dark ? "dark" : ""} h-full`}>
      <div className={`flex items-center justify-between border-b px-4 py-3 ${dark ? "border-white/10" : "border-[#f0f0f0] dark:border-night-line"}`}>
        <div className="flex items-center gap-2">
          <span className="grid h-7 w-7 place-items-center rounded-[8px]" style={{ background: dark ? "rgba(255,255,255,0.08)" : "#f4f4f4", color }}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className={`text-[10px] font-medium leading-4 ${dark ? "text-white" : "text-[#141414] dark:text-night-ink"}`}>{title}</p>
            <p className={`lp-mono text-[7px] ${dark ? "text-white/35" : "text-[#adadad] dark:text-night-muted"}`}>{role}</p>
          </div>
        </div>
        <span className={`rounded-full px-2 py-0.5 text-[7px] font-medium ${dark ? "bg-white/10 text-white/60" : "bg-[#f4f4f4] dark:bg-night-raised text-[#8a8a8a] dark:text-night-muted"}`}>Approved</span>
      </div>
      <div className="p-4">
        <p className={`text-[11.5px] leading-[1.55] ${dark ? "text-white/55" : "text-[#7a7a7a] dark:text-night-body"}`}>{description}</p>
        <div className="mt-3">{children}</div>
      </div>
    </div>
  );
}

export default function Roles() {
  return (
    <section id="roles" className="lp-section" aria-labelledby="roles-title">
      <div className="lp-container">
        <div className="lp-roles-panel">
          <div className="mx-auto flex max-w-[640px] flex-col items-center text-center">
            <Reveal y={12}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.05] dark:border-white/[0.05] bg-white dark:bg-night-card px-3 py-1.5 text-[11px] font-medium text-[#4a4a4a] dark:text-night-body shadow-[0_4px_14px_-10px_rgba(20,20,20,0.3)]">
                <ShieldCheck className="h-3 w-3 text-[#0066ff] dark:text-night-blue" /> Role-based workspace
              </span>
            </Reveal>
            <Reveal delay={0.05} y={16}>
              <h2 id="roles-title" className="lp-h2 mt-4 text-[#141414] dark:text-night-ink">
                One platform.
                <br />
                Three perspectives.
              </h2>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mt-4 max-w-[480px] text-[16px] leading-[1.55] tracking-[-0.01em] text-[#8a8a8a] dark:text-night-muted">
                Analysts investigate. Managers decide. Administrators control access. The same evidence stays behind every view.
              </p>
            </Reveal>
          </div>

          <div className="lp-roles-stage">
            <div className="lp-role-wrap" data-role="analyst">
              <RoleShell
                role="Trade Operations Analyst"
                title="Analyst"
                description="Review assigned breaks, trace the evidence and propose corrected terms. Approval is never yours alone."
                icon={UserRoundCheck}
                color="#0066ff"
              >
                <div className="rounded-lg border border-[#f0f0f0] dark:border-night-line bg-white dark:bg-night-card p-2.5">
                  <div className="flex items-center justify-between">
                    <MicroLabel>Assigned to you</MicroLabel>
                    <span className="font-mono text-[9px] font-semibold text-[#141414] dark:text-night-ink">8 open</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {[
                      ["FX-1001", "Rate break", "₹2,50,000", "red"],
                      ["IRS-2044", "Rate mismatch", "Unquantified", "amber"],
                      ["EQ-8810", "Quantity", "₹84,200", "amber"],
                    ].map(([ref, reason, diff, tone]) => (
                      <div key={ref} className="flex items-center gap-2 rounded-md border border-[#f2f2f2] dark:border-night-line px-2 py-1.5">
                        <span className="w-10 font-mono text-[7.5px] font-medium text-[#3f3f3f] dark:text-night-ink">{ref}</span>
                        <span className="flex-1 truncate text-[7px] text-[#9a9a9a] dark:text-night-muted">{reason}</span>
                        <span className={`font-mono text-[7px] ${tone === "red" ? "text-[#b3262a] dark:text-night-red" : "text-[#a66200] dark:text-night-amber"}`}>{diff}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex gap-1.5">
                  <span className="flex h-6 flex-1 items-center justify-center rounded-md bg-[#141414] text-[7.5px] font-medium text-white">Inspect evidence</span>
                  <span className="flex h-6 items-center justify-center rounded-md border border-[#e8e8e8] dark:border-night-line bg-white dark:bg-night-card px-2 text-[7.5px] font-medium text-[#4a4a4a] dark:text-night-body">Propose</span>
                </div>
                <p className="mt-2 flex items-center gap-1 text-[7px] text-[#a4a4a4] dark:text-night-muted"><ShieldCheck className="h-2.5 w-2.5" /> Cannot approve own proposal</p>
              </RoleShell>
            </div>

            <div className="lp-role-wrap" data-role="manager">
              <RoleShell
                role="Operations Manager"
                title="Manager"
                description="Monitor desk risk, review the evidence and approve or return every proposed financial change."
                icon={ClipboardCheck}
                color="#ccff00"
                dark
              >
                <div className="rounded-lg border border-white/10 bg-white/[0.045] p-2.5">
                  <div className="flex items-center justify-between">
                    <MicroLabel className="!text-white/35">Pending approval</MicroLabel>
                    <span className="rounded-full bg-[#ccff00]/15 px-1.5 py-0.5 font-mono text-[7px] font-semibold text-[#ccff00]">3</span>
                  </div>
                  <div className="mt-2 rounded-md bg-white/[0.06] p-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[8px] font-medium text-white">FX-1001 · v3</span>
                      <Status tone="amber">Review</Status>
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 font-mono text-[8px]">
                      <span className="text-white/35 line-through">85.45</span>
                      <ArrowRight className="h-2.5 w-2.5 text-white/25" />
                      <span className="font-medium text-[#ccff00]">85.20</span>
                    </div>
                    <p className="mt-1 text-[6.5px] leading-3 text-white/35">₹2,50,000 break · evidence attached</p>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <span className="flex h-6 items-center justify-center gap-1 rounded-md bg-[#ccff00] text-[7.5px] font-semibold text-[#141414]"><Check className="h-2.5 w-2.5" /> Approve</span>
                    <span className="flex h-6 items-center justify-center rounded-md border border-white/15 text-[7.5px] font-medium text-white/60">Return</span>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-md bg-white/[0.045] px-2 py-1.5">
                  <span className="flex items-center gap-1 text-[7px] text-white/40"><Clock3 className="h-2.5 w-2.5" /> Desk deadline</span>
                  <span className="font-mono text-[7.5px] text-[#ffb4b6]">18h 24m</span>
                </div>
                <p className="mt-2 flex items-center gap-1 text-[7px] text-white/35"><Fingerprint className="h-2.5 w-2.5" /> Checker must differ from maker</p>
              </RoleShell>
            </div>

            <div className="lp-role-wrap" data-role="admin">
              <RoleShell
                role="Administrator"
                title="Administrator"
                description="Approve registrations, assign roles and review integration, policy and learning configuration."
                icon={UsersRound}
                color="#635bff"
              >
                <div className="rounded-lg border border-[#f0f0f0] dark:border-night-line bg-white dark:bg-night-card p-2.5">
                  <div className="flex items-center justify-between">
                    <MicroLabel>Registration requests</MicroLabel>
                    <span className="font-mono text-[9px] font-semibold text-[#141414] dark:text-night-ink">2 pending</span>
                  </div>
                  <div className="mt-2 space-y-1">
                    {[
                      ["New analyst", "Requested role", "Review"],
                      ["New manager", "Requested role", "Review"],
                    ].map(([name, meta, action]) => (
                      <div key={name} className="flex items-center gap-2 rounded-md bg-[#fbfbfb] dark:bg-night-card px-2 py-1.5">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-[#efedff] dark:bg-night-violet-soft text-[#4b44d6] dark:text-night-blue"><UsersRound className="h-2.5 w-2.5" /></span>
                        <div className="min-w-0 flex-1">
                          <p className="text-[7.5px] font-medium text-[#3f3f3f] dark:text-night-ink">{name}</p>
                          <p className="text-[6.5px] text-[#a4a4a4] dark:text-night-muted">{meta}</p>
                        </div>
                        <span className="rounded bg-white dark:bg-night-card px-1.5 py-0.5 text-[6.5px] font-medium text-[#4b44d6] dark:text-night-blue shadow-sm">{action}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between rounded-md border border-[#f0f0f0] dark:border-night-line px-2 py-1.5">
                  <span className="flex items-center gap-1 text-[7px] text-[#7a7a7a] dark:text-night-body"><GitCompareArrows className="h-2.5 w-2.5 text-[#635bff] dark:text-night-blue" /> Learning configuration</span>
                  <ArrowUpRight className="h-2.5 w-2.5 text-[#b0b0b0] dark:text-night-muted" />
                </div>
                <p className="mt-2 flex items-center gap-1 text-[7px] text-[#a4a4a4] dark:text-night-muted"><KeyRound className="h-2.5 w-2.5" /> Role checks run server-side</p>
              </RoleShell>
            </div>
          </div>

          <Reveal delay={0.15} className="relative z-10 flex flex-col items-center gap-3 pb-12">
            <CtaLink href="#workspace" variant="primary">
              Explore the Workspace
            </CtaLink>
            <p className="flex items-center gap-1.5 text-[10px] text-[#a4a4a4] dark:text-night-muted">
              <Database className="h-3 w-3" /> One desk, three permission sets, one audit history.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
