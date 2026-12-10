"use client";

import * as React from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleAlert,
  ClipboardCheck,
  Clock3,
  Database,
  GitCompareArrows,
  Inbox,
  LayoutDashboard,
  Search,
  Settings2,
  ShieldCheck,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { cn } from "../../lib/cn";
import { Eyebrow, Reveal } from "./primitives";
import { ConcordatMark } from "./logo";
import { Avatar, MicroLabel, PulseDot, Status } from "./chrome";

const ease = [0.22, 1, 0.36, 1] as const;

function useCount(target: number, start: boolean, duration = 1.25) {
  const reduce = useReducedMotion();
  const [value, setValue] = React.useState(0);

  React.useEffect(() => {
    if (!start) return;
    if (reduce) {
      setValue(target);
      return;
    }
    let frame = 0;
    const started = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - started) / (duration * 1000), 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, reduce, start, target]);

  return value;
}

function Stat({ label, value, sub, tone, start, delay }: {
  label: string;
  value: number;
  sub: string;
  tone: "ink" | "green" | "red" | "blue";
  start: boolean;
  delay: number;
}) {
  const count = useCount(value, start);
  const colors = {
    ink: "text-[#141414] dark:text-night-ink",
    green: "text-[#0d7a3b] dark:text-night-green",
    red: "text-[#b3262a] dark:text-night-red",
    blue: "text-[#0052d9] dark:text-night-blue",
  } as const;
  const bars = {
    ink: "#141414",
    green: "#12a150",
    red: "#e5484d",
    blue: "#0066ff",
  } as const;
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay, ease }}
      className="lp-dash-stat relative overflow-hidden"
    >
      <span className="absolute left-0 top-0 h-full w-[2px]" style={{ background: bars[tone] }} />
      <p className="text-[8px] font-medium uppercase tracking-[0.08em] text-[#9a9a9a] dark:text-night-muted">{label}</p>
      <div className="mt-1 flex items-end justify-between gap-2">
        <span className={cn("text-[22px] font-semibold leading-none tracking-[-0.055em] tabular-nums", colors[tone])}>
          {count.toLocaleString("en-US")}
        </span>
        <span className="mb-0.5 flex items-center gap-0.5 text-[7px] text-[#9a9a9a] dark:text-night-muted">
          {tone === "green" ? <TrendingUp className="h-2.5 w-2.5 text-[#12a150] dark:text-night-green" /> : null}
          {sub}
        </span>
      </div>
    </motion.div>
  );
}

const activity = [
  { day: "Mon", value: 58 },
  { day: "Tue", value: 66 },
  { day: "Wed", value: 61 },
  { day: "Thu", value: 74 },
  { day: "Fri", value: 82 },
  { day: "Sat", value: 34 },
  { day: "Sun", value: 28 },
];

const exceptions = [
  ["FX-1001", "HSBC", "₹2,50,000", "18h 24m", "Critical", "red"],
  ["IRS-2044", "DBS", "Unquantified", "2d 06h", "High", "amber"],
  ["EQ-8810", "Citi", "₹84,200", "3d 11h", "Medium", "amber"],
  ["FX-0988", "Barclays", "₹12,400", "4d 02h", "Low", "gray"],
] as const;

const deadlines = [
  ["FX-1001", "12 Dec · 16:00", "18h 24m", 82, "#e5484d"],
  ["IRS-2044", "13 Dec · 10:00", "2d 06h", 56, "#f59e0b"],
  ["EQ-8810", "14 Dec · 15:30", "3d 11h", 34, "#0066ff"],
];

export default function Workspace() {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });

  return (
    <section id="workspace" className="relative overflow-hidden bg-[#141414] py-20 text-white lg:py-28" aria-labelledby="workspace-title">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.35) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(90% 70% at 50% 0%, #000, transparent 80%)",
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[560px] w-[900px] -translate-x-1/2 rounded-full opacity-30 blur-[100px]"
        style={{ background: "radial-gradient(circle, rgba(0,102,255,.55), transparent 68%)" }}
        aria-hidden="true"
      />

      <div className="lp-container relative">
        <div className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <Reveal y={14}><Eyebrow number="07" label="Workspace" inverse /></Reveal>
            <Reveal delay={0.06} y={18}>
              <h2 id="workspace-title" className="lp-h2 mt-5 max-w-[720px] text-white">
                Clarity across your
                <br />
                entire trade operation.
              </h2>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-5 max-w-[470px] text-[16px] leading-[1.6] tracking-[-0.01em] text-white/50">
                Trades, confirmations, breaks and settlement deadlines in one place. Everyone sees the same state, the same evidence and the next decision.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.16} className="lg:pb-1">
            <div className="flex flex-col items-start gap-2 rounded-[18px] border border-white/10 bg-white/[0.045] p-3.5 lg:w-[220px]">
              <span className="flex items-center gap-1.5 text-[9px] font-medium text-[#ccff00]"><PulseDot className="[&>span]:bg-[#ccff00]" /> Demonstration data</span>
              <p className="text-[9px] leading-4 text-white/40">Synthetic desk values, updated for illustration. Not live customer data.</p>
            </div>
          </Reveal>
        </div>

        <div ref={ref} className="mt-11">
          <Reveal y={34} delay={0.08}>
            <div className="mx-auto max-w-[1060px] rounded-[26px] border border-white/10 bg-white/[0.06] p-2 shadow-[0_50px_100px_-40px_rgba(0,0,0,0.9)] backdrop-blur-sm sm:p-3">
              <div className="lp-dashboard">
                <div className="flex h-11 items-center justify-between gap-3 border-b border-[#ededed] dark:border-night-line px-3">
                  <div className="flex items-center gap-2.5">
                    <ConcordatMark size={22} />
                    <span className="text-[11px] font-semibold tracking-[-0.04em] text-[#141414] dark:text-night-ink">Concordat <span className="font-normal text-[#9a9a9a] dark:text-night-muted">AI</span></span>
                    <span className="h-3 w-px bg-[#ededed] dark:bg-night-raised" />
                    <span className="text-[8px] font-medium uppercase tracking-[0.08em] text-[#9a9a9a] dark:text-night-muted">Operations</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="hidden h-6 items-center gap-1.5 rounded-md border border-[#ededed] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card px-2 text-[8px] text-[#a4a4a4] dark:text-night-muted sm:flex">
                      <Search className="h-2.5 w-2.5" /> Search trades, references…
                    </span>
                    <span className="grid h-6 w-6 place-items-center rounded-md border border-[#ededed] dark:border-night-line text-[#8a8a8a] dark:text-night-muted"><Bell className="h-3 w-3" /></span>
                    <Avatar initials="AR" color="#0066ff" size={22} />
                  </div>
                </div>

                <div className="grid grid-cols-[1fr] sm:grid-cols-[142px_1fr]">
                  <aside className="hidden border-r border-[#ededed] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card p-2 sm:block">
                    <div className="space-y-0.5">
                      {[
                        [LayoutDashboard, "Overview", true],
                        [Database, "Trade blotter", false],
                        [Inbox, "Confirmations", false],
                        [GitCompareArrows, "Workbench", false],
                        [ClipboardCheck, "Approvals", false],
                        [ChartNoAxesCombined, "Reports", false],
                      ].map(([Icon, label, active]) => {
                        const I = Icon as React.ComponentType<{ className?: string }>;
                        return (
                          <div key={String(label)} className={cn("flex items-center gap-2 rounded-md px-2 py-[7px] text-[8.5px] font-medium", active ? "bg-[#141414] text-white" : "text-[#7a7a7a] dark:text-night-body")}>
                            <I className="h-3 w-3" /> {label as string}
                            {label === "Approvals" ? <span className="ml-auto rounded-full bg-[#fff4df] dark:bg-night-amber-soft px-1 py-0.5 font-mono text-[6px] text-[#a66200] dark:text-night-amber">3</span> : null}
                          </div>
                        );
                      })}
                    </div>
                    <p className="lp-mono px-2 pb-1 pt-3 text-[6.5px] text-[#b0b0b0] dark:text-night-muted">Administration</p>
                    <div className="space-y-0.5">
                      {[
                        [UsersRound, "Users"],
                        [Activity, "Activity"],
                        [Settings2, "Policies"],
                      ].map(([Icon, label]) => {
                        const I = Icon as React.ComponentType<{ className?: string }>;
                        return (
                          <div key={String(label)} className="flex items-center gap-2 rounded-md px-2 py-[7px] text-[8.5px] text-[#8a8a8a] dark:text-night-muted">
                            <I className="h-3 w-3" /> {label as string}
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-8 rounded-lg border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card p-2">
                      <div className="flex items-center gap-1.5">
                        <ShieldCheck className="h-3 w-3 text-[#12a150] dark:text-night-green" />
                        <span className="text-[7.5px] font-medium text-[#3f3f3f] dark:text-night-ink">Approved desk</span>
                      </div>
                      <p className="mt-1 text-[6.5px] leading-3 text-[#a4a4a4] dark:text-night-muted">Role: Operations Manager</p>
                    </div>
                  </aside>

                  <div className="min-w-0 p-2.5 sm:p-3">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-medium tracking-[-0.03em] text-[#141414] dark:text-night-ink">Operations overview</p>
                        <p className="mt-0.5 text-[8px] text-[#9a9a9a] dark:text-night-muted">Synthetic desk · 10 Dec 2026</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Status tone="green">Live demo</Status>
                        <span className="rounded-md border border-[#ededed] dark:border-night-line px-1.5 py-1 font-mono text-[7px] text-[#8a8a8a] dark:text-night-muted">Settlement T+2</span>
                      </div>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-1.5 lg:grid-cols-4">
                      <Stat label="Total trades" value={1284} sub="+42 this week" tone="ink" start={inView} delay={0.05} />
                      <Stat label="Matched trades" value={1196} sub="93.1% auto" tone="green" start={inView} delay={0.1} />
                      <Stat label="Open exceptions" value={47} sub="12 priority" tone="red" start={inView} delay={0.15} />
                      <Stat label="Pending confirmations" value={41} sub="9 due <24h" tone="blue" start={inView} delay={0.2} />
                    </div>

                    <div className="mt-2 grid gap-2 lg:grid-cols-[1.35fr_0.65fr]">
                      <div className="rounded-[10px] border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card p-2.5">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-[8.5px] font-medium text-[#3f3f3f] dark:text-night-ink">Matching activity</p>
                            <p className="mt-0.5 text-[7px] text-[#a4a4a4] dark:text-night-muted">Documents processed · last 7 days</p>
                          </div>
                          <span className="flex items-center gap-1 font-mono text-[8px] font-medium text-[#0d7a3b] dark:text-night-green">
                            <ArrowUpRight className="h-2.5 w-2.5" /> 93.1%
                          </span>
                        </div>
                        <div className="mt-2.5 flex h-[86px] items-end gap-1.5">
                          {activity.map((item, index) => (
                            <div key={item.day} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
                              <motion.span
                                className="w-full rounded-t-[3px]"
                                style={{
                                  background: index === 4 ? "#0066ff" : index === 5 || index === 6 ? "#dfe9ff" : "#cddfff",
                                }}
                                initial={{ height: 0 }}
                                animate={inView ? { height: `${item.value}%` } : undefined}
                                transition={{ duration: 0.7, delay: 0.25 + index * 0.055, ease }}
                              />
                              <span className="text-[6px] uppercase tracking-[0.06em] text-[#b0b0b0] dark:text-night-muted">{item.day}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-[10px] border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card p-2.5">
                        <div className="flex items-center justify-between">
                          <p className="text-[8.5px] font-medium text-[#3f3f3f] dark:text-night-ink">Settlement deadlines</p>
                          <span className="lp-mono text-[6.5px] text-[#b0b0b0] dark:text-night-muted">9 pending</span>
                        </div>
                        <div className="mt-1.5 space-y-1.5">
                          {deadlines.map(([ref, date, time, width, color]) => (
                            <div key={String(ref)}>
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[7px] font-medium text-[#3f3f3f] dark:text-night-ink">{ref}</span>
                                <span className="font-mono text-[6.5px] text-[#8a8a8a] dark:text-night-muted">{date}</span>
                              </div>
                              <div className="mt-1 flex items-center gap-1.5">
                                <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-[#f1f1f1] dark:bg-night-raised">
                                  <motion.span
                                    className="block h-full rounded-full"
                                    style={{ background: color as string }}
                                    initial={{ width: 0 }}
                                    animate={inView ? { width: `${width}%` } : undefined}
                                    transition={{ duration: 0.7, delay: 0.4, ease }}
                                  />
                                </span>
                                <span className="w-8 text-right font-mono text-[6.5px] text-[#7a7a7a] dark:text-night-body">{time}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2 flex items-center gap-1 rounded-md bg-[#fdecec] dark:bg-night-red-soft px-1.5 py-1 text-[6.5px] font-medium text-[#b3262a] dark:text-night-red">
                          <Clock3 className="h-2 w-2" /> FX-1001 within 24 hours
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 rounded-[10px] border border-[#ededed] dark:border-night-line bg-white dark:bg-night-card">
                      <div className="flex items-center justify-between border-b border-[#f2f2f2] dark:border-night-line px-2.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[8.5px] font-medium text-[#3f3f3f] dark:text-night-ink">Priority exceptions</p>
                          <span className="rounded-full bg-[#fdecec] dark:bg-night-red-soft px-1 py-0.5 font-mono text-[6px] text-[#b3262a] dark:text-night-red">12</span>
                        </div>
                        <span className="flex items-center gap-0.5 text-[7px] text-[#8a8a8a] dark:text-night-muted">View all <ChevronRight className="h-2 w-2" /></span>
                      </div>
                      <div className="grid grid-cols-[48px_1fr_58px_44px_38px] gap-1 px-2.5 py-1 text-[6px] uppercase tracking-[0.07em] text-[#b0b0b0] dark:text-night-muted">
                        <span>Trade</span><span>Counterparty</span><span className="text-right">Difference</span><span className="text-right">Deadline</span><span className="text-right">State</span>
                      </div>
                      {exceptions.map(([ref, cp, diff, deadline, state, tone]) => (
                        <div key={ref} className="grid grid-cols-[48px_1fr_58px_44px_38px] items-center gap-1 border-t border-[#f5f5f5] dark:border-night-line px-2.5 py-[5px] text-[7px]">
                          <span className="font-mono font-medium text-[#262626] dark:text-night-ink">{ref}</span>
                          <span className="truncate text-[#7a7a7a] dark:text-night-body">{cp}</span>
                          <span className={cn("text-right font-mono", diff === "Unquantified" ? "text-[#a66200] dark:text-night-amber" : "text-[#b3262a] dark:text-night-red")}>{diff}</span>
                          <span className="text-right font-mono text-[#7a7a7a] dark:text-night-body">{deadline}</span>
                          <span className="flex justify-end"><Status tone={tone as "red" | "amber" | "gray"}>{state}</Status></span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
          <p className="mx-auto mt-4 max-w-[1060px] px-1 text-[9.5px] leading-4 text-white/35">
            Demonstration data only. Figures and trade references are synthetic and do not represent a live desk or customer activity.
          </p>
        </div>
      </div>
    </section>
  );
}
