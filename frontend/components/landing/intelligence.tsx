"use client";

import {
  ArrowUpRight,
  Check,
  ChevronRight,
  CircleAlert,
  Database,
  FileSearch,
  GitCompareArrows,
  LockKeyhole,
  Send,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from "lucide-react";
import { AppIcon, CtaLink, Eyebrow, Reveal } from "./primitives";
import { Status } from "./chrome";

const appIcons = [
  { icon: FileSearch, color: "#0066ff" },
  { icon: Database, color: "#141414" },
  { icon: GitCompareArrows, color: "#635bff" },
  { icon: ShieldCheck, color: "#12a150" },
  { icon: Sparkles, color: "#ccff00", foreground: "#141414" },
  { icon: UserRoundCheck, color: "#f59e0b" },
];

export default function Intelligence() {
  return (
    <section id="intelligence" className="lp-section" aria-labelledby="intelligence-title">
      <div className="lp-container">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:gap-16">
          <div>
            <Reveal y={14}>
              <Eyebrow number="03" label="Concordat Intelligence" />
            </Reveal>
            <Reveal delay={0.06} y={18}>
              <h2 id="intelligence-title" className="lp-h2 mt-4 max-w-[500px] text-[#141414] dark:text-night-ink">
                Understand the difference.
                <br />
                Know what comes next.
              </h2>
            </Reveal>
            <Reveal delay={0.12}>
              <p className="mt-5 max-w-[440px] text-[17px] leading-[1.55] tracking-[-0.012em] text-[#7a7a7a] dark:text-night-body">
                Ask about a break in plain language. Concordat separates the evidence from the hypothesis, then points to a controlled next step.
              </p>
            </Reveal>
            <Reveal delay={0.18} className="mt-7">
              <CtaLink href="#tour" variant="primary" size="default">
                Explore Intelligence
              </CtaLink>
            </Reveal>
            <Reveal delay={0.24} className="mt-8 flex items-center gap-2.5">
              {appIcons.map((item, index) => (
                <AppIcon
                  key={index}
                  icon={item.icon}
                  color={item.color}
                  foreground={item.foreground}
                  size={32}
                  radius={10}
                />
              ))}
            </Reveal>
            <Reveal delay={0.3}>
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-[#9a9a9a] dark:text-night-muted">
                <LockKeyhole className="h-3 w-3" /> Reads controlled fields. Cannot approve or write financial terms.
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.08} y={28}>
            <div className="relative">
              <div className="absolute -inset-x-4 -bottom-4 top-8 rounded-[36px] bg-[#f4f4f4] dark:bg-night-raised" aria-hidden="true" />
              <div className="relative overflow-hidden rounded-[28px] border border-black/[0.055] dark:border-white/[0.055] bg-[#f7f7f7] dark:bg-night-raised p-2.5 shadow-[0_30px_70px_-50px_rgba(20,20,20,0.4)] sm:p-3">
                <div className="flex items-center justify-between px-2 pb-2.5 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-[#141414] text-[#ccff00]">
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-[11px] font-medium leading-4 text-[#141414] dark:text-night-ink">Concordat Intelligence</p>
                      <p className="lp-mono text-[8px] text-[#a4a4a4] dark:text-night-muted">Case FX-1001</p>
                    </div>
                  </div>
                  <Status tone="green">Grounded in evidence</Status>
                </div>

                <div className="rounded-[20px] border border-black/[0.055] dark:border-white/[0.055] bg-white dark:bg-night-card p-3 shadow-[0_12px_30px_-28px_rgba(20,20,20,0.35)] sm:p-4">
                  <div className="ml-auto max-w-[84%] rounded-[14px] rounded-br-[5px] bg-[#f0f0f0] dark:bg-night-raised px-3 py-2.5">
                    <p className="text-[12px] leading-[1.5] text-[#3f3f3f] dark:text-night-ink">
                      Why is FX-1001 out of agreement, and what should I do?
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#eef4ff] dark:bg-night-blue-soft text-[#0066ff] dark:text-night-blue">
                      <Sparkles className="h-3 w-3" />
                    </span>
                    <p className="text-[11px] font-medium text-[#141414] dark:text-night-ink">I compared the external confirmation with the trade record.</p>
                  </div>

                  <div className="mt-3 overflow-hidden rounded-[14px] border border-[#e8f2ea] dark:border-night-line bg-white dark:bg-night-card">
                    <div className="flex items-center justify-between gap-3 border-b border-[#eef6f0] dark:border-night-line bg-[#f3faf5] dark:bg-night-green-soft px-3 py-2">
                      <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#0d7a3b] dark:text-night-green">
                        <ShieldCheck className="h-3 w-3" /> What the records show
                      </span>
                      <span className="lp-mono text-[8px] text-[#8aaba0] dark:text-night-green">2 sources</span>
                    </div>
                    <div className="grid divide-y divide-[#f1f1f1] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                      <div className="p-3">
                        <p className="text-[8px] uppercase tracking-[0.08em] text-[#a4a4a4] dark:text-night-muted">Internal trade</p>
                        <p className="mt-1 font-mono text-[13px] font-medium text-[#141414] dark:text-night-ink">85.20</p>
                        <p className="mt-0.5 text-[9px] text-[#8a8a8a] dark:text-night-muted">USD / INR · 1,000,000</p>
                      </div>
                      <div className="p-3">
                        <p className="text-[8px] uppercase tracking-[0.08em] text-[#a4a4a4] dark:text-night-muted">External confirmation</p>
                        <p className="mt-1 font-mono text-[13px] font-medium text-[#b3262a] dark:text-night-red">85.45</p>
                        <p className="mt-0.5 text-[9px] text-[#8a8a8a] dark:text-night-muted">Broker Confirmation.pdf · p.1</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-[#f1f1f1] dark:border-night-line px-3 py-2">
                      <span className="text-[9px] text-[#7a7a7a] dark:text-night-body">Disputed difference</span>
                      <span className="font-mono text-[11px] font-semibold text-[#b3262a] dark:text-night-red">₹2,50,000</span>
                    </div>
                  </div>

                  <div className="mt-3 rounded-[14px] border border-dashed border-[#eccf9a] dark:border-night-line bg-[#fffaf1] dark:bg-night-amber-soft p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#a66200] dark:text-night-amber">
                        <CircleAlert className="h-3 w-3" /> Possible cause
                      </span>
                      <span className="rounded-full bg-white/80 dark:bg-night-card/80 px-1.5 py-0.5 text-[7.5px] font-medium text-[#a66200] dark:text-night-amber">Not verified</span>
                    </div>
                    <p className="mt-1.5 text-[11.5px] leading-[1.5] text-[#6f4a10] dark:text-night-amber">
                      The counterparty may have applied a different quote convention or a stale rate. A corrected confirmation would resolve it.
                    </p>
                  </div>

                  <div className="mt-3 flex flex-col gap-2 rounded-[14px] bg-[#f3f7ff] dark:bg-night-blue-soft p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 grid h-5 w-5 place-items-center rounded-full bg-[#0066ff] text-white">
                        <ChevronRight className="h-3 w-3" />
                      </span>
                      <div>
                        <p className="text-[10px] font-medium text-[#141414] dark:text-night-ink">Recommended next step</p>
                        <p className="mt-0.5 text-[10px] leading-4 text-[#5c6f8f] dark:text-night-blue">Request a corrected confirmation and keep the case open for review.</p>
                      </div>
                    </div>
                    <span className="inline-flex h-7 shrink-0 items-center justify-center rounded-full bg-white dark:bg-night-card px-2.5 text-[9px] font-medium text-[#0052d9] dark:text-night-blue shadow-sm">
                      Propose action
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 rounded-full border border-[#ececec] dark:border-night-line bg-[#fbfbfb] dark:bg-night-card py-1 pl-3 pr-1">
                    <span className="truncate text-[10px] text-[#adadad] dark:text-night-muted">Ask about FX-1001…</span>
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#141414] text-white">
                      <Send className="h-2.5 w-2.5" />
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 px-1">
                    <span className="flex items-center gap-1 text-[8px] text-[#12a150] dark:text-night-green"><Check className="h-2.5 w-2.5" strokeWidth={3} /> Facts calculated in the app</span>
                    <span className="flex items-center gap-1 text-[8px] text-[#9a9a9a] dark:text-night-muted"><LockKeyhole className="h-2.5 w-2.5" /> AI cannot approve</span>
                    <span className="ml-auto font-mono text-[7.5px] text-[#c0c0c0] dark:text-night-muted">Responses may suggest, never decide.</span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
